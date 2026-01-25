import { Engine } from "./core/engine.js";
import { Input } from "./core/input.js";
import { Player } from "./entities/player.js";
import { Enemy } from "./entities/enemy.js";
import { SpritePlayer } from "./entities/sprite-player.js";
import { SpriteEnemy } from "./entities/sprite-enemy.js";
import { TrainingDummy } from "./entities/training-dummy.js";
import { DefenseHUD, DefenseScreenEffects } from "./ui/defense-hud.js";
import { CHARACTER_TYPES } from "./character-types.js";
import { addFighterStyles } from "./ui/fighter-styles.js";

let engine, input, player, enemy;
let gameState = "playing";
let currentRound = 1;
let maxRounds = 3;
let playerWins = 0;
let enemyWins = 0;
let hitRegistered = { player: false, enemy: false };

let playerDefenseHUD, enemyDefenseHUD, defenseScreenEffects;

let root, bgLayer, entitiesLayer, uiLayer;
let playerEl, enemyEl;
let overlayEl, btnContinue, btnRestart;
let hudEl, roundEl, scoreEl, roundTimerEl;
let playerHealthBar, enemyHealthBar;
let playerWinsDisplay, enemyWinsDisplay;

let trainingMode = false;
let trainingDamageEl = null;
let trainingDamageHideTimer = null;
let trainingHitEvents = [];
const TRAINING_DPS_WINDOW_S = 1.0;

let startTime = 0;
let pauseStartedAt = 0;
let pausedDuration = 0;
let score = 0;

const ROUND_DURATION = 90; // seconds
let roundTimeRemaining = ROUND_DURATION;

const BASE_WIDTH = 960;
const BASE_HEIGHT = 540;

function loadGameConfig() {
  try {
    const configStr = sessionStorage.getItem("gameConfig");
    if (configStr) {
      const config = JSON.parse(configStr);
      console.log("Loaded game config:", config);
      return config;
    }
  } catch (e) {
    console.error("Error loading game config:", e);
  }
  return null;
}

function init() {
  const gameConfig = loadGameConfig();

  trainingMode = gameConfig?.mode === "training";

  if (gameConfig && gameConfig.rounds) {
    maxRounds = parseInt(gameConfig.rounds);
  }

  const mount = document.getElementById("game");
  if (!mount) throw new Error("#game element not found");

  if (mount.tagName.toLowerCase() === "canvas") {
    const replacement = document.createElement("div");
    replacement.id = mount.id;
    mount.replaceWith(replacement);
    root = replacement;
  } else {
    root = mount;
  }

  Object.assign(root.style, {
    position: "relative",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    background: "#1a1a1a",
    userSelect: "none",
    touchAction: "none",
  });

  bgLayer = document.createElement("div");
  entitiesLayer = document.createElement("div");
  uiLayer = document.createElement("div");

  [bgLayer, entitiesLayer, uiLayer].forEach((l) => {
    Object.assign(l.style, {
      position: "absolute",
      inset: "0 0 0 0",
      width: BASE_WIDTH + "px",
      height: BASE_HEIGHT + "px",
      transformOrigin: "top left",
    });
  });

  const maps = [
    "assets/maps/map1.png",
    "assets/maps/map2.png",
    "assets/maps/map3.png",
    "assets/maps/map4.png",
    "assets/maps/map5.png",
    "assets/maps/map6.png",
    "assets/maps/map7.png",
    "assets/maps/map8.png",
    "assets/maps/map9.png",
    "assets/maps/map10.png",
    "assets/maps/map11.png",
    "assets/maps/map12.png",
    "assets/maps/map13.png",
    "assets/maps/map14.png",
    "assets/maps/map15.png",
    "assets/maps/map16.png",
    "assets/maps/map17.png",
    "assets/maps/map18.png",
    "assets/maps/map19.png",
    "assets/maps/map20.png",
    "assets/maps/map21.png",
    "assets/maps/map22.png",
    "assets/maps/map23.png",
    "assets/maps/map24.png",
  ];

  // Use selected map or random
  let selectedMapPath;
  if (gameConfig?.map && gameConfig.map !== "random") {
    const mapIndex = parseInt(gameConfig.map) - 1;
    selectedMapPath =
      maps[mapIndex] || maps[Math.floor(Math.random() * maps.length)];
  } else {
    selectedMapPath = maps[Math.floor(Math.random() * maps.length)];
  }

  // Background
  Object.assign(bgLayer.style, {
    backgroundImage: `url('${selectedMapPath}')`,
    backgroundSize: "100% 100%",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  });

  root.appendChild(bgLayer);
  root.appendChild(entitiesLayer);
  root.appendChild(uiLayer);

  // Add fighter styles
  addFighterStyles();

  updateScale();
  window.addEventListener("resize", updateScale);

  input = new Input();

  // Get character info
  const characterId = gameConfig?.character?.id || "1";
  const charInfo = CHARACTER_TYPES[characterId] || CHARACTER_TYPES[1];
  const difficulty = gameConfig?.difficulty || "normal";

  // Create player - use sprite-based or CSS-based depending on character
  if (charInfo.useSprite) {
    // Use customScale if defined, otherwise calculate based on sprite size
    const playerScale =
      charInfo.customScale ||
      (charInfo.spriteConfig?.spriteWidth === 128 ? 2 : 2.5);
    player = new SpritePlayer({
      name: gameConfig?.character?.name || charInfo.name,
      x: 150,
      y: 300,
      strength: parseInt(gameConfig?.character?.strength) || 75,
      speed: parseInt(gameConfig?.character?.speed) || 80,
      defense: parseInt(gameConfig?.character?.defense) || 65,
      facing: 1,
      scale: playerScale,
      spriteConfig: charInfo.spriteConfig,
    });
  } else {
    player = new Player({
      name: gameConfig?.character?.name || "Player",
      x: 150,
      y: 400,
      characterType: charInfo.type,
      color: charInfo.color,
      strength: parseInt(gameConfig?.character?.strength) || 70,
      speed: parseInt(gameConfig?.character?.speed) || 70,
      defense: parseInt(gameConfig?.character?.defense) || 70,
      facing: 1,
    });
  }

  // Create enemy - randomly pick a sprite-based enemy from available characters
  if (trainingMode) {
    // Training mode: stationary dummy in the middle
    enemy = new TrainingDummy({
      name: "Training Dummy",
      x: BASE_WIDTH / 2 - 64,
      y: 400,
      characterType: "dummy",
      facing: -1,
    });
  } else {
    const spriteEnemyTypes = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]; // Characters with sprites (including Gotoku, Onre, Yurei, Graffiti Artist)
    const randomEnemyId =
      spriteEnemyTypes[Math.floor(Math.random() * spriteEnemyTypes.length)];
    const enemyCharInfo = CHARACTER_TYPES[randomEnemyId];

    // 70% chance of sprite enemy, 30% CSS enemy
    const useSpriteEnemy = Math.random() < 0.7;

    if (useSpriteEnemy && enemyCharInfo?.useSprite) {
      // Use customScale if defined, otherwise calculate based on sprite size
      const enemyScale =
        enemyCharInfo.customScale ||
        (enemyCharInfo.spriteConfig?.spriteWidth === 128 ? 2 : 2.5);
      enemy = new SpriteEnemy({
        name: enemyCharInfo.name + " (Enemy)",
        x: 650,
        y: 300,
        strength: 70,
        speed: 65,
        defense: 60,
        facing: -1,
        difficulty: difficulty,
        scale: enemyScale,
        spriteConfig: enemyCharInfo.spriteConfig,
      });
    } else {
      enemy = new Enemy({
        name: "Dark Fighter",
        x: 680,
        y: 400,
        characterType: "enemy",
        color: "#ff4400",
        strength: 65,
        speed: 60,
        defense: 60,
        facing: -1,
        difficulty: difficulty,
        aggressiveness:
          difficulty === "easy" ? 0.3 : difficulty === "hard" ? 0.7 : 0.5,
      });
    }
  }

  // Create fighter elements
  playerEl = createFighterEl("player");
  enemyEl = createFighterEl("enemy");
  entitiesLayer.appendChild(playerEl);
  entitiesLayer.appendChild(enemyEl);

  player.attach(playerEl);
  enemy.attach(enemyEl);

  // Create HUD
  createHUD();
  createHealthBars();
  createDefenseHUD();
  createPauseOverlay();

  if (trainingMode) {
    createTrainingDamageUI();
  }

  engine = new Engine(update, render);

  // Show intro or start immediately
  if (gameConfig?.mode === "arcade") {
    showRoundStart(currentRound, () => {
      engine.start();
      startTime = performance.now();
    });
  } else {
    engine.start();
    startTime = performance.now();
  }

  // Pause toggle
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") togglePause();
  });
}

function createFighterEl(type) {
  const el = document.createElement("div");
  el.className = `fighter ${type}`;
  return el;
}

function createHUD() {
  hudEl = document.createElement("div");
  Object.assign(hudEl.style, {
    position: "absolute",
    top: "10px",
    left: "50%",
    transform: "translateX(-50%)",
    color: "#fff",
    fontFamily: "'Arial Black', sans-serif",
    textAlign: "center",
    zIndex: "5",
  });

  roundTimerEl = document.createElement("div");
  roundTimerEl.style.fontSize = "2rem";
  roundTimerEl.style.color = "#ffffff";
  roundTimerEl.style.textShadow = "0 0 12px rgba(0,0,0,0.8)";
  roundTimerEl.style.letterSpacing = "2px";

  roundEl = document.createElement("div");
  roundEl.style.fontSize = "1.5rem";
  roundEl.style.color = "#ff9900";
  roundEl.style.textShadow = "0 0 10px rgba(255,153,0,0.8)";

  scoreEl = document.createElement("div");
  scoreEl.style.fontSize = "1rem";
  scoreEl.style.marginTop = "5px";

  hudEl.appendChild(roundTimerEl);
  hudEl.appendChild(roundEl);
  hudEl.appendChild(scoreEl);
  uiLayer.appendChild(hudEl);

  // Wins display
  playerWinsDisplay = document.createElement("div");
  Object.assign(playerWinsDisplay.style, {
    position: "absolute",
    top: "60px",
    left: "20px",
    color: "#00ff00",
    fontSize: "1.2rem",
    fontFamily: "'Arial Black', sans-serif",
  });
  uiLayer.appendChild(playerWinsDisplay);

  enemyWinsDisplay = document.createElement("div");
  Object.assign(enemyWinsDisplay.style, {
    position: "absolute",
    top: "60px",
    right: "20px",
    color: "#ff4400",
    fontSize: "1.2rem",
    fontFamily: "'Arial Black', sans-serif",
  });
  uiLayer.appendChild(enemyWinsDisplay);

  updateHUD();
}

function updateHUD() {
  if (roundEl) roundEl.textContent = `ROUND ${currentRound}`;
  if (scoreEl) scoreEl.textContent = `Score: ${Math.floor(score)}`;
  if (playerWinsDisplay)
    playerWinsDisplay.textContent = "🏆".repeat(playerWins);
  if (enemyWinsDisplay) enemyWinsDisplay.textContent = "🏆".repeat(enemyWins);
  updateRoundTimerUI();
}

function createPauseOverlay() {
  overlayEl = document.createElement("div");
  Object.assign(overlayEl.style, {
    position: "absolute",
    inset: "0",
    background: "rgba(0,0,0,0.7)",
    display: "none",
    alignItems: "center",
    justifyContent: "center",
    zIndex: "100",
  });

  const panel = document.createElement("div");
  Object.assign(panel.style, {
    background: "linear-gradient(135deg, #1a1a2e 0%, #0a0a0a 100%)",
    color: "#fff",
    padding: "30px 50px",
    borderRadius: "15px",
    textAlign: "center",
    border: "3px solid #ff9900",
    boxShadow: "0 0 30px rgba(255,153,0,0.5)",
  });

  const title = document.createElement("div");
  title.id = "pause-title";
  title.textContent = "PAUSED";
  Object.assign(title.style, {
    fontSize: "2rem",
    color: "#ff9900",
    marginBottom: "20px",
    letterSpacing: "3px",
  });

  const buttonStyle = {
    padding: "12px 30px",
    margin: "10px",
    fontSize: "1rem",
    fontWeight: "bold",
    border: "2px solid #ff9900",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.3s",
    fontFamily: "'Arial Black', sans-serif",
  };

  btnContinue = document.createElement("button");
  btnContinue.textContent = "▶ CONTINUE";
  Object.assign(btnContinue.style, buttonStyle);
  btnContinue.style.background =
    "linear-gradient(135deg, #ff9900 0%, #ff6600 100%)";
  btnContinue.style.color = "#000";
  btnContinue.addEventListener("click", resumeGame);

  btnRestart = document.createElement("button");
  btnRestart.textContent = "↺ RESTART";
  Object.assign(btnRestart.style, buttonStyle);
  btnRestart.style.background = "transparent";
  btnRestart.style.color = "#ff9900";
  btnRestart.addEventListener("click", restartGame);

  const btnMenu = document.createElement("button");
  btnMenu.textContent = "🏠 MENU";
  Object.assign(btnMenu.style, buttonStyle);
  btnMenu.style.background = "transparent";
  btnMenu.style.color = "#ff9900";
  btnMenu.addEventListener("click", () => {
    window.location.href = "home.html";
  });

  panel.appendChild(title);
  panel.appendChild(document.createElement("br"));
  panel.appendChild(btnContinue);
  panel.appendChild(btnRestart);
  panel.appendChild(btnMenu);
  overlayEl.appendChild(panel);
  uiLayer.appendChild(overlayEl);
}

function update(dt) {
  if (gameState !== "playing") return;

  // Round timer (only for non-training matches)
  if (!trainingMode) {
    roundTimeRemaining = Math.max(0, roundTimeRemaining - dt);
    updateRoundTimerUI();
    if (roundTimeRemaining <= 0) {
      handleTimeUp();
      return;
    }
  }

  player.update(dt, input, enemy);
  enemy.update(dt, input, player);

  // Update input state AFTER reading (for justPressed tracking)
  input.update();

  // Only reset hit registration when the attack is no longer active
  if (!player.attackBox.active) {
    hitRegistered.player = false;
  }
  if (!enemy.attackBox.active) {
    hitRegistered.enemy = false;
  }

  if (player.isAttackHitting(enemy) && !hitRegistered.player) {
    const damageResult = enemy.takeDamage(player.attackBox.damage, player);
    const damage =
      typeof damageResult === "object" ? damageResult.damage : damageResult;

    hitRegistered.player = true;

    if (damage > 0) {
      score += damage * 10;
      showHitEffect(enemy);

      // Register hit for block charge regeneration
      if (typeof damageResult === "object" && !damageResult.blocked) {
        player.defenseSystem.registerHit();
      }
    }

    if (trainingMode) {
      showTrainingDps(damage);
    }

    if (typeof damageResult === "object") {
      if (damageResult.blocked) {
        showBlockEffect(enemy, damageResult.perfectBlock);
        if (damageResult.perfectBlock && defenseScreenEffects) {
          defenseScreenEffects.triggerEffect("perfect_block");
        }
      }
    }
  }

  if (enemy.isAttackHitting(player) && !hitRegistered.enemy) {
    const damageResult = player.takeDamage(enemy.attackBox.damage, enemy);
    const damage =
      typeof damageResult === "object" ? damageResult.damage : damageResult;

    hitRegistered.enemy = true;

    if (damage > 0) {
      showHitEffect(player);

      // Register hit for block charge regeneration
      if (typeof damageResult === "object" && !damageResult.blocked) {
        enemy.defenseSystem.registerHit();
      }
    }

    if (typeof damageResult === "object") {
      if (damageResult.blocked) {
        showBlockEffect(player, damageResult.perfectBlock);
        if (damageResult.perfectBlock && defenseScreenEffects) {
          defenseScreenEffects.triggerEffect("perfect_block");
        }
      }
    }
  }

  updateHealthBars();
  updateDefenseHUD();
  updateHUD();

  if (!trainingMode && (player.health <= 0 || enemy.health <= 0)) {
    endRound(player.health > 0);
  }
}

function createTrainingDamageUI() {
  if (trainingDamageEl) return;

  trainingDamageEl = document.createElement("div");
  trainingDamageEl.id = "training-damage";
  Object.assign(trainingDamageEl.style, {
    position: "absolute",
    top: "140px",
    left: "50%",
    transform: "translateX(-50%)",
    color: "#ff9900",
    fontSize: "2.2rem",
    fontFamily: "'Arial Black', sans-serif",
    textShadow: "0 0 14px rgba(255,153,0,0.8)",
    opacity: "0",
    transition: "opacity 0.15s ease",
    zIndex: "10",
    pointerEvents: "none",
    userSelect: "none",
  });
  trainingDamageEl.textContent = "";
  uiLayer.appendChild(trainingDamageEl);
}

function showTrainingDps(damage) {
  if (!trainingDamageEl) return;

  const nowS = performance.now() / 1000;
  const dmg = Number.isFinite(damage) ? Math.max(0, Math.floor(damage)) : 0;

  trainingHitEvents.push({ t: nowS, damage: dmg });
  const cutoff = nowS - TRAINING_DPS_WINDOW_S;
  while (trainingHitEvents.length && trainingHitEvents[0].t < cutoff) {
    trainingHitEvents.shift();
  }

  const total = trainingHitEvents.reduce((sum, e) => sum + e.damage, 0);
  const dps = total / TRAINING_DPS_WINDOW_S;
  trainingDamageEl.textContent = `DPS: ${Math.round(dps)}`;
  trainingDamageEl.style.opacity = "1";

  if (trainingDamageHideTimer) {
    clearTimeout(trainingDamageHideTimer);
  }
  trainingDamageHideTimer = setTimeout(() => {
    if (trainingDamageEl) trainingDamageEl.style.opacity = "0";
  }, 900);
}

function showHitEffect(fighter) {
  if (fighter.el) {
    const body = fighter.el.querySelector(".fighter-body");
    if (body) {
      body.classList.add("hit-flash");
      setTimeout(() => body.classList.remove("hit-flash"), 300);
    }
  }
}

function showBlockEffect(fighter, isPerfect) {
  if (fighter.el) {
    const effectClass = isPerfect ? "perfect-block-flash" : "block-flash";
    fighter.el.classList.add(effectClass);
    setTimeout(() => fighter.el.classList.remove(effectClass), 150);
  }
}

function endRound(playerWon) {
  gameState = "round_end";
  engine.pause();

  if (playerWon) {
    playerWins++;
    score += 500;
  } else {
    enemyWins++;
  }

  updateHUD();

  // Check for match end
  const winsNeeded = Math.ceil(maxRounds / 2);
  if (playerWins >= winsNeeded || enemyWins >= winsNeeded) {
    // Match over
    setTimeout(() => showGameOverScreen(playerWins >= winsNeeded), 1000);
  } else {
    // Next round
    currentRound++;
    setTimeout(() => {
      player.reset(150);
      enemy.reset(680);
      roundTimeRemaining = ROUND_DURATION;
      updateHealthBars();
      updateRoundTimerUI();
      showRoundStart(currentRound, () => {
        gameState = "playing";
        engine.resume();
      });
    }, 1500);
  }
}

function showRoundStart(round, callback) {
  const overlay = document.createElement("div");
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    background: "rgba(0,0,0,0.8)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    zIndex: "9999",
  });

  const roundText = document.createElement("div");
  roundText.textContent = `ROUND ${round}`;
  Object.assign(roundText.style, {
    fontSize: "5rem",
    color: "#ff9900",
    fontFamily: "'Arial Black', sans-serif",
    textShadow: "0 0 30px rgba(255,153,0,0.8)",
    animation: "scaleIn 0.5s ease-out",
  });

  const fightText = document.createElement("div");
  fightText.textContent = "FIGHT!";
  Object.assign(fightText.style, {
    fontSize: "3rem",
    color: "#fff",
    fontFamily: "'Arial Black', sans-serif",
    marginTop: "20px",
    opacity: "0",
    animation: "fadeIn 0.5s ease-out 0.5s forwards",
  });

  overlay.appendChild(roundText);
  overlay.appendChild(fightText);
  document.body.appendChild(overlay);

  setTimeout(() => {
    overlay.style.transition = "opacity 0.3s";
    overlay.style.opacity = "0";
    setTimeout(() => {
      overlay.remove();
      callback();
    }, 300);
  }, 1500);
}

function render() {
  player.render(false);
  enemy.render(false);
}

function togglePause() {
  if (gameState === "paused") resumeGame();
  else if (gameState === "playing") pauseGame();
}

function pauseGame() {
  if (gameState !== "playing") return;
  gameState = "paused";
  pauseStartedAt = performance.now();
  overlayEl.style.display = "flex";
  document.getElementById("pause-title").textContent = "PAUSED";
  btnContinue.style.display = "inline-block";
  engine.pause();
}

function resumeGame() {
  if (gameState !== "paused") return;
  gameState = "playing";
  pausedDuration += performance.now() - pauseStartedAt;
  overlayEl.style.display = "none";
  engine.resume();
}

function restartGame() {
  currentRound = 1;
  playerWins = 0;
  enemyWins = 0;
  score = 0;
  roundTimeRemaining = ROUND_DURATION;
  player.reset(150);
  enemy.reset(680);
  updateHealthBars();
  updateHUD();
  gameState = "playing";
  overlayEl.style.display = "none";
  engine.resume();
}

// Helpers
function formatTimeSeconds(seconds) {
  const totalSec = Math.max(0, Math.ceil(seconds));
  const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function showGameOverScreen(playerWon) {
  // Create a custom game over overlay
  const gameOverOverlay = document.createElement("div");
  Object.assign(gameOverOverlay.style, {
    position: "fixed",
    inset: "0",
    background: "rgba(0, 0, 0, 0.95)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    zIndex: "9999",
    color: "#fff",
    fontFamily: "'Arial Black', 'Impact', sans-serif",
    animation: "fadeIn 0.5s ease-out",
  });

  // Result title
  const resultTitle = document.createElement("div");
  resultTitle.textContent = playerWon ? "VICTORY!" : "DEFEAT!";
  Object.assign(resultTitle.style, {
    fontSize: "5rem",
    color: playerWon ? "#00ff00" : "#ff0000",
    textShadow: playerWon
      ? "0 0 30px rgba(0, 255, 0, 0.8), 0 0 60px rgba(0, 255, 0, 0.5)"
      : "0 0 30px rgba(255, 0, 0, 0.8), 0 0 60px rgba(255, 0, 0, 0.5)",
    marginBottom: "30px",
    letterSpacing: "8px",
    animation: "scaleIn 0.6s ease-out",
  });

  // Subtitle
  const subtitle = document.createElement("div");
  subtitle.textContent = playerWon ? "YOU WIN!" : "GAME OVER";
  Object.assign(subtitle.style, {
    fontSize: "2rem",
    color: "#ff9900",
    textShadow: "0 0 15px rgba(255, 153, 0, 0.8)",
    marginBottom: "40px",
    letterSpacing: "4px",
    animation: "fadeIn 0.8s ease-out 0.3s both",
  });

  // Stats panel
  const statsPanel = document.createElement("div");
  Object.assign(statsPanel.style, {
    background: "rgba(0, 0, 0, 0.7)",
    padding: "20px 40px",
    borderRadius: "10px",
    border: "2px solid #ff9900",
    marginBottom: "40px",
    boxShadow: "0 0 20px rgba(255, 153, 0, 0.4)",
    animation: "fadeIn 1s ease-out 0.5s both",
  });

  const finalScore = document.createElement("div");
  finalScore.textContent = `FINAL SCORE: ${Math.floor(score)}`;
  Object.assign(finalScore.style, {
    fontSize: "1.5rem",
    color: "#fff",
    marginBottom: "10px",
    textAlign: "center",
  });

  statsPanel.appendChild(finalScore);

  // Buttons container
  const buttonsContainer = document.createElement("div");
  Object.assign(buttonsContainer.style, {
    display: "flex",
    gap: "20px",
    animation: "fadeIn 1.2s ease-out 0.7s both",
  });

  // Restart button
  const restartBtn = document.createElement("button");
  restartBtn.textContent = "⟳ RESTART";
  Object.assign(restartBtn.style, {
    padding: "15px 40px",
    fontSize: "1.2rem",
    fontWeight: "bold",
    background: "linear-gradient(135deg, #ff9900 0%, #ff6600 100%)",
    color: "#000",
    border: "3px solid #ffcc00",
    borderRadius: "8px",
    cursor: "pointer",
    letterSpacing: "2px",
    boxShadow: "0 5px 15px rgba(255, 153, 0, 0.5)",
    transition: "all 0.3s ease",
    fontFamily: "'Arial Black', sans-serif",
  });
  restartBtn.addEventListener("mouseenter", () => {
    restartBtn.style.transform = "translateY(-3px)";
    restartBtn.style.boxShadow = "0 8px 20px rgba(255, 153, 0, 0.8)";
  });
  restartBtn.addEventListener("mouseleave", () => {
    restartBtn.style.transform = "translateY(0)";
    restartBtn.style.boxShadow = "0 5px 15px rgba(255, 153, 0, 0.5)";
  });
  restartBtn.addEventListener("click", () => {
    gameOverOverlay.remove();
    restartGame();
  });

  // Home button
  const homeBtn = document.createElement("button");
  homeBtn.textContent = "🏠 MAIN MENU";
  Object.assign(homeBtn.style, {
    padding: "15px 40px",
    fontSize: "1.2rem",
    fontWeight: "bold",
    background: "linear-gradient(135deg, #555 0%, #333 100%)",
    color: "#fff",
    border: "3px solid #666",
    borderRadius: "8px",
    cursor: "pointer",
    letterSpacing: "2px",
    boxShadow: "0 5px 15px rgba(0, 0, 0, 0.5)",
    transition: "all 0.3s ease",
    fontFamily: "'Arial Black', sans-serif",
  });
  homeBtn.addEventListener("mouseenter", () => {
    homeBtn.style.transform = "translateY(-3px)";
    homeBtn.style.background = "linear-gradient(135deg, #666 0%, #444 100%)";
    homeBtn.style.boxShadow = "0 8px 20px rgba(255, 153, 0, 0.4)";
    homeBtn.style.borderColor = "#ff9900";
  });
  homeBtn.addEventListener("mouseleave", () => {
    homeBtn.style.transform = "translateY(0)";
    homeBtn.style.background = "linear-gradient(135deg, #555 0%, #333 100%)";
    homeBtn.style.boxShadow = "0 5px 15px rgba(0, 0, 0, 0.5)";
    homeBtn.style.borderColor = "#666";
  });
  homeBtn.addEventListener("click", () => {
    window.location.href = "home.html";
  });

  buttonsContainer.appendChild(restartBtn);
  buttonsContainer.appendChild(homeBtn);

  gameOverOverlay.appendChild(resultTitle);
  gameOverOverlay.appendChild(subtitle);
  gameOverOverlay.appendChild(statsPanel);
  gameOverOverlay.appendChild(buttonsContainer);

  // Add animations
  const style = document.createElement("style");
  style.textContent = `
    @keyframes scaleIn {
      from {
        opacity: 0;
        transform: scale(0.5);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `;
  document.head.appendChild(style);

  document.body.appendChild(gameOverOverlay);
}

function hideOverlay() {
  overlayEl.style.display = "none";
}

function updateScale() {
  if (!root) return;

  const containerWidth = root.offsetWidth;
  const containerHeight = root.offsetHeight;

  // Calculate scale to match the container size
  const scaleX = containerWidth / BASE_WIDTH;
  const scaleY = containerHeight / BASE_HEIGHT;
  const scale = Math.min(scaleX, scaleY);

  // Apply scale transform to all layers
  [bgLayer, entitiesLayer, uiLayer].forEach((layer) => {
    if (layer) {
      layer.style.transform = `scale(${scale})`;
    }
  });
}

function createHealthBars() {
  // Player health bar (left side)
  const playerHealthContainer = document.createElement("div");
  Object.assign(playerHealthContainer.style, {
    position: "absolute",
    top: "20px",
    left: "20px",
    width: "300px",
    height: "30px",
    background: "rgba(0, 0, 0, 0.5)",
    border: "2px solid #fff",
    borderRadius: "4px",
    overflow: "hidden",
  });

  playerHealthBar = document.createElement("div");
  Object.assign(playerHealthBar.style, {
    width: "100%",
    height: "100%",
    background: "linear-gradient(90deg, #00ff00, #88ff00)",
    transition: "width 0.3s ease",
  });

  playerHealthContainer.appendChild(playerHealthBar);
  uiLayer.appendChild(playerHealthContainer);

  // Player name label (use character name if available)
  const gameConfig = loadGameConfig();
  const playerName =
    gameConfig && gameConfig.character && gameConfig.character.name
      ? gameConfig.character.name.toUpperCase()
      : "PLAYER";
  const playerLabel = document.createElement("div");
  playerLabel.textContent = playerName;
  Object.assign(playerLabel.style, {
    position: "absolute",
    top: "2px",
    left: "22px",
    color: "#fff",
    fontSize: "10px",
    fontWeight: "bold",
    textShadow: "1px 1px 2px black",
  });
  uiLayer.appendChild(playerLabel);

  // Enemy health bar (right side)
  const enemyHealthContainer = document.createElement("div");
  Object.assign(enemyHealthContainer.style, {
    position: "absolute",
    top: "20px",
    right: "20px",
    width: "300px",
    height: "30px",
    background: "rgba(0, 0, 0, 0.5)",
    border: "2px solid #fff",
    borderRadius: "4px",
    overflow: "hidden",
  });

  enemyHealthBar = document.createElement("div");
  Object.assign(enemyHealthBar.style, {
    width: "100%",
    height: "100%",
    background: "linear-gradient(90deg, #ff4400, #ff0000)",
    transition: "width 0.3s ease",
    marginLeft: "auto",
  });

  enemyHealthContainer.appendChild(enemyHealthBar);
  uiLayer.appendChild(enemyHealthContainer);

  // Enemy name label
  const enemyLabel = document.createElement("div");
  enemyLabel.textContent = "ENEMY";
  Object.assign(enemyLabel.style, {
    position: "absolute",
    top: "2px",
    right: "22px",
    color: "#fff",
    fontSize: "10px",
    fontWeight: "bold",
    textShadow: "1px 1px 2px black",
  });
  uiLayer.appendChild(enemyLabel);
}

function updateHealthBars() {
  if (playerHealthBar) {
    const playerHealthPercent = Math.max(0, (player.health / 100) * 100);
    playerHealthBar.style.width = playerHealthPercent + "%";

    // Change color based on health
    if (playerHealthPercent < 30) {
      playerHealthBar.style.background =
        "linear-gradient(90deg, #ff0000, #ff4400)";
    } else if (playerHealthPercent < 60) {
      playerHealthBar.style.background =
        "linear-gradient(90deg, #ffaa00, #ffff00)";
    } else {
      playerHealthBar.style.background =
        "linear-gradient(90deg, #00ff00, #88ff00)";
    }
  }

  if (enemyHealthBar) {
    const enemyHealthPercent = Math.max(0, (enemy.health / 100) * 100);
    enemyHealthBar.style.width = enemyHealthPercent + "%";
  }
}

// ============================================================================
// DEFENSE HUD FUNCTIONS
// ============================================================================

function createDefenseHUD() {
  // Create defense HUD for player (left side)
  playerDefenseHUD = new DefenseHUD(uiLayer, true);

  // Create defense HUD for enemy (right side)
  enemyDefenseHUD = new DefenseHUD(uiLayer, false);

  // Create screen effects overlay
  defenseScreenEffects = new DefenseScreenEffects(root);
}

function updateDefenseHUD() {
  // Update player defense HUD
  if (playerDefenseHUD && player.defenseSystem) {
    playerDefenseHUD.update(player.defenseSystem);

    // Update fighter visual based on defense state
    updateFighterDefenseVisuals(player);
  }

  // Update enemy defense HUD
  if (enemyDefenseHUD && enemy.defenseSystem) {
    enemyDefenseHUD.update(enemy.defenseSystem);

    // Update fighter visual based on defense state
    updateFighterDefenseVisuals(enemy);
  }
}

function updateFighterDefenseVisuals(fighter) {
  if (!fighter || !fighter.el || !fighter.defenseSystem) return;

  const ds = fighter.defenseSystem;

  // Toggle visual classes based on defense state
  fighter.el.classList.toggle("invincible", ds.isInvincible);

  // Perfect block flash
  if (ds.perfectBlockFlashTimer > 0) {
    fighter.el.classList.add("perfect-block-flash");
  } else {
    fighter.el.classList.remove("perfect-block-flash");
  }
}

function showCharacterIntro(character, callback) {
  const introOverlay = document.createElement("div");
  Object.assign(introOverlay.style, {
    position: "fixed",
    inset: "0",
    background:
      "linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #0a0a0a 100%)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    zIndex: "9999",
    color: "#fff",
    fontFamily: "'Arial Black', 'Impact', sans-serif",
  });

  const characterName = document.createElement("div");
  characterName.textContent = character.name.toUpperCase();
  Object.assign(characterName.style, {
    fontSize: "4rem",
    color: "#ff9900",
    textShadow: "0 0 20px rgba(255, 153, 0, 0.8)",
    marginBottom: "20px",
    letterSpacing: "4px",
    animation: "fadeInScale 0.8s ease-out",
  });

  const readyText = document.createElement("div");
  readyText.textContent = "READY TO FIGHT!";
  Object.assign(readyText.style, {
    fontSize: "2rem",
    color: "#fff",
    textShadow: "0 0 10px rgba(255, 255, 255, 0.6)",
    letterSpacing: "3px",
    animation: "fadeIn 1s ease-out 0.5s both",
  });

  introOverlay.appendChild(characterName);
  introOverlay.appendChild(readyText);
  document.body.appendChild(introOverlay);

  // Add animations
  const style = document.createElement("style");
  style.textContent = `
    @keyframes fadeInScale {
      from {
        opacity: 0;
        transform: scale(0.5);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  `;
  document.head.appendChild(style);

  // Remove intro after 2 seconds
  setTimeout(() => {
    introOverlay.style.transition = "opacity 0.5s ease-out";
    introOverlay.style.opacity = "0";
    setTimeout(() => {
      introOverlay.remove();
      callback();
    }, 500);
  }, 2000);
}

init();

function updateRoundTimerUI() {
  if (roundTimerEl) {
    roundTimerEl.textContent = formatTimeSeconds(roundTimeRemaining);
  }
}

function handleTimeUp() {
  if (trainingMode || gameState !== "playing") return;

  gameState = "round_end";
  engine.pause();

  const playerHealth = Math.max(0, player.health);
  const enemyHealth = Math.max(0, enemy.health);

  let playerWon;
  if (playerHealth === enemyHealth) {
    playerWon = true; // Tie-break in favor of player
  } else {
    playerWon = playerHealth > enemyHealth;
  }

  endRound(playerWon);
}
