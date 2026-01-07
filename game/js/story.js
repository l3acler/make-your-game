// js/story.js - Story Mode Game Logic
import { Engine } from "./core/engine.js";
import { Input } from "./core/input.js";
import { Player } from "./entities/player.js";
import { Enemy } from "./entities/enemy.js";
import { SpritePlayer } from "./entities/sprite-player.js";
import { SpriteEnemy } from "./entities/sprite-enemy.js";
import { DefenseHUD, DefenseScreenEffects } from "./ui/defense-hud.js";
import { CHARACTER_TYPES } from "./character-types.js";
import { addFighterStyles } from "./ui/fighter-styles.js";

let currentScene = "scene-prologue";
let currentFight = 0;
let totalScore = 0;
let engine, input, player, enemy;
let gameState = "idle"; // idle, playing, paused, ended

// Round system
let currentRound = 1;
let maxRounds = 3;
let playerWins = 0;
let enemyWins = 0;

// Hit registration to prevent multi-hit
let hitRegistered = { player: false, enemy: false };

// Defense HUD elements
let playerDefenseHUD, enemyDefenseHUD, defenseScreenEffects;

// Game elements
let root, bgLayer, entitiesLayer, uiLayer;
let playerEl, enemyEl;
let playerHealthBar, enemyHealthBar;

const BASE_WIDTH = 960;
const BASE_HEIGHT = 540;

// Fight configurations - REBOOT Story Bosses
const fights = [
  null, // index 0 unused
  {
    name: "Hitler Bot",
    type: "enemy",
    strength: 60,
    speed: 50,
    defense: 45,
    difficulty: "medium",
    aggressiveness: 0.5,
    useSprite: false,
    victoryScene: "scene-hitler-bot-victory",
    defeatMessage:
      "I wish I had seen you in the selection pool… instead of watching your programming life die here.",
  },
  {
    name: "Yaman",
    type: "boss",
    strength: 90,
    speed: 70,
    defense: 80,
    difficulty: "hard",
    aggressiveness: 0.75,
    useSprite: true,
    victoryScene: "coming-soon",
    defeatMessage: "Your programming life has ended here… as I warned.",
  },
];

// Load game config
function loadGameConfig() {
  try {
    const configStr = sessionStorage.getItem("gameConfig");
    if (configStr) {
      return JSON.parse(configStr);
    }
  } catch (e) {
    console.error("Error loading config:", e);
  }
  return null;
}

// Scene navigation
function goToScene(sceneId) {
  // Hide current scene
  document
    .querySelectorAll(".story-scene")
    .forEach((s) => s.classList.remove("active"));
  // Show new scene
  const nextScene = document.getElementById(sceneId);
  if (nextScene) {
    nextScene.classList.add("active");
    currentScene = sceneId;
  }
}

// Withdraw - return to home page
function withdrawStory() {
  window.location.href = "home.html";
}

// Retreat - return to main menu
function retreatToMenu() {
  window.location.href = "home.html";
}

// Start a fight
function startFight(fightNum) {
  currentFight = fightNum;
  currentRound = 1;
  playerWins = 0;
  enemyWins = 0;
  document.getElementById("story-container").style.display = "none";
  document.getElementById("fight-container").classList.add("active");
  initFight(fightNum);
}

function initFight(fightNum) {
  const fightConfig = fights[fightNum];
  const config = loadGameConfig();

  // Setup game container
  root = document.getElementById("game");
  root.innerHTML = "";

  Object.assign(root.style, {
    position: "relative",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    background: "#1a1a1a",
  });

  // Create layers
  bgLayer = document.createElement("div");
  entitiesLayer = document.createElement("div");
  uiLayer = document.createElement("div");

  [bgLayer, entitiesLayer, uiLayer].forEach((l) => {
    Object.assign(l.style, {
      position: "absolute",
      inset: "0",
      width: BASE_WIDTH + "px",
      height: BASE_HEIGHT + "px",
      transformOrigin: "top left",
    });
  });

  bgLayer.style.backgroundImage = "url('assets/backgroond.png')";
  bgLayer.style.backgroundSize = "100% 100%";
  bgLayer.style.backgroundPosition = "center";
  bgLayer.style.backgroundRepeat = "no-repeat";

  root.appendChild(bgLayer);
  root.appendChild(entitiesLayer);
  root.appendChild(uiLayer);

  addFighterStyles();
  updateScale();
  window.addEventListener("resize", updateScale);

  input = new Input();

  // Get character type info
  const charId = config?.character?.id || "1";
  const charType = CHARACTER_TYPES[charId] || CHARACTER_TYPES[1];

  // Create player - sprite or CSS based
  if (charType.useSprite) {
    const playerScale = charType.customScale || 2.5;
    player = new SpritePlayer({
      name: config?.character?.name || charType.name || "Player",
      x: 150,
      y: 300,
      strength: parseInt(config?.character?.strength) || 75,
      speed: parseInt(config?.character?.speed) || 80,
      defense: parseInt(config?.character?.defense) || 65,
      facing: 1,
      scale: playerScale,
      spriteConfig: charType.spriteConfig,
    });
  } else {
    player = new Player({
      name: config?.character?.name || charType.name || "Player",
      x: 150,
      y: 400,
      characterType: charType.type,
      strength: parseInt(config?.character?.strength) || 70,
      speed: parseInt(config?.character?.speed) || 70,
      defense: parseInt(config?.character?.defense) || 70,
      facing: 1,
    });
  }

  // Create enemy based on fight - sprite or CSS based
  if (fightConfig.useSprite) {
    enemy = new SpriteEnemy({
      name: fightConfig.name,
      x: 650,
      y: 300,
      strength: fightConfig.strength,
      speed: fightConfig.speed,
      defense: fightConfig.defense,
      facing: -1,
      difficulty: fightConfig.difficulty,
      scale: 2.5,
    });
  } else {
    enemy = new Enemy({
      name: fightConfig.name,
      x: 680,
      y: 400,
      characterType: fightConfig.type,
      strength: fightConfig.strength,
      speed: fightConfig.speed,
      defense: fightConfig.defense,
      facing: -1,
      difficulty: fightConfig.difficulty,
      aggressiveness: fightConfig.aggressiveness,
    });
  }

  // Create fighter elements
  playerEl = document.createElement("div");
  playerEl.className = "fighter player";
  enemyEl = document.createElement("div");
  enemyEl.className = "fighter enemy";

  entitiesLayer.appendChild(playerEl);
  entitiesLayer.appendChild(enemyEl);

  player.attach(playerEl);
  enemy.attach(enemyEl);

  createHealthBars(fightConfig.name);
  createFightHUD(fightNum, fightConfig.name);
  createDefenseHUD();
  createPauseOverlay();

  engine = new Engine(update, render);

  // Add ESC key listener for pause
  window.addEventListener("keydown", handleKeyDown);

  // Show fight intro
  showFightIntro(fightNum, fightConfig.name, () => {
    gameState = "playing";
    engine.start();
  });
}

// Handle keyboard input for pause/resume
function handleKeyDown(e) {
  if (e.key === "Escape") {
    togglePause();
  }
}

// Pause overlay element
let pauseOverlay = null;

function createPauseOverlay() {
  pauseOverlay = document.createElement("div");
  Object.assign(pauseOverlay.style, {
    position: "absolute",
    inset: "0",
    background: "rgba(0,0,0,0.8)",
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

  const btnContinue = document.createElement("button");
  btnContinue.textContent = "▶ CONTINUE";
  Object.assign(btnContinue.style, buttonStyle);
  btnContinue.style.background =
    "linear-gradient(135deg, #ff9900 0%, #ff6600 100%)";
  btnContinue.style.color = "#000";
  btnContinue.addEventListener("click", resumeGame);

  const btnStory = document.createElement("button");
  btnStory.textContent = "📖 BACK TO STORY";
  Object.assign(btnStory.style, buttonStyle);
  btnStory.style.background = "transparent";
  btnStory.style.color = "#ff9900";
  btnStory.addEventListener("click", returnToStory);

  const btnMenu = document.createElement("button");
  btnMenu.textContent = "🏠 MAIN MENU";
  Object.assign(btnMenu.style, buttonStyle);
  btnMenu.style.background = "transparent";
  btnMenu.style.color = "#ff9900";
  btnMenu.addEventListener("click", () => {
    window.location.href = "home.html";
  });

  panel.appendChild(title);
  panel.appendChild(document.createElement("br"));
  panel.appendChild(btnContinue);
  panel.appendChild(btnStory);
  panel.appendChild(btnMenu);
  pauseOverlay.appendChild(panel);
  uiLayer.appendChild(pauseOverlay);
}

function togglePause() {
  if (gameState === "paused") {
    resumeGame();
  } else if (gameState === "playing") {
    pauseGame();
  }
}

function pauseGame() {
  if (gameState !== "playing") return;
  gameState = "paused";
  if (pauseOverlay) pauseOverlay.style.display = "flex";
  engine.pause();
}

function resumeGame() {
  if (gameState !== "paused") return;
  gameState = "playing";
  if (pauseOverlay) pauseOverlay.style.display = "none";
  engine.resume();
}

function returnToStory() {
  // Stop the fight and return to story scene
  gameState = "idle";
  if (engine) engine.pause();
  window.removeEventListener("keydown", handleKeyDown);

  // Hide fight container
  document.getElementById("fight-container").classList.remove("active");
  document.getElementById("story-container").style.display = "flex";

  // Stay on current scene
  goToScene(currentScene);
}

function createHealthBars(enemyName) {
  // Player health
  const playerContainer = document.createElement("div");
  Object.assign(playerContainer.style, {
    position: "absolute",
    top: "20px",
    left: "20px",
    width: "300px",
  });

  const playerLabel = document.createElement("div");
  playerLabel.textContent = loadGameConfig()?.character?.name || "PLAYER";
  playerLabel.style.cssText =
    "color: #fff; font-size: 0.8rem; margin-bottom: 5px; font-weight: bold; text-shadow: 1px 1px 2px black;";

  const playerBarBg = document.createElement("div");
  playerBarBg.style.cssText =
    "width: 100%; height: 25px; background: rgba(0,0,0,0.5); border: 2px solid #fff; border-radius: 5px; overflow: hidden;";

  playerHealthBar = document.createElement("div");
  playerHealthBar.style.cssText =
    "width: 100%; height: 100%; background: linear-gradient(90deg, #00ff00, #88ff00); transition: width 0.3s;";

  playerBarBg.appendChild(playerHealthBar);
  playerContainer.appendChild(playerLabel);
  playerContainer.appendChild(playerBarBg);
  uiLayer.appendChild(playerContainer);

  // Enemy health
  const enemyContainer = document.createElement("div");
  Object.assign(enemyContainer.style, {
    position: "absolute",
    top: "20px",
    right: "20px",
    width: "300px",
    textAlign: "right",
  });

  const enemyLabel = document.createElement("div");
  enemyLabel.textContent = enemyName.toUpperCase();
  enemyLabel.style.cssText =
    "color: #fff; font-size: 0.8rem; margin-bottom: 5px; font-weight: bold; text-shadow: 1px 1px 2px black;";

  const enemyBarBg = document.createElement("div");
  enemyBarBg.style.cssText =
    "width: 100%; height: 25px; background: rgba(0,0,0,0.5); border: 2px solid #fff; border-radius: 5px; overflow: hidden;";

  enemyHealthBar = document.createElement("div");
  enemyHealthBar.style.cssText =
    "width: 100%; height: 100%; background: linear-gradient(90deg, #ff4400, #ff0000); transition: width 0.3s; margin-left: auto;";

  enemyBarBg.appendChild(enemyHealthBar);
  enemyContainer.appendChild(enemyLabel);
  enemyContainer.appendChild(enemyBarBg);
  uiLayer.appendChild(enemyContainer);
}

function createDefenseHUD() {
  // Create defense HUD for player (left side)
  playerDefenseHUD = new DefenseHUD(uiLayer, true);

  // Create defense HUD for enemy (right side)
  enemyDefenseHUD = new DefenseHUD(uiLayer, false);

  // Create screen effects overlay
  defenseScreenEffects = new DefenseScreenEffects(root);
}

function createFightHUD(fightNum, bossName) {
  const hud = document.createElement("div");
  hud.id = "fight-hud";
  Object.assign(hud.style, {
    position: "absolute",
    top: "10px",
    left: "50%",
    transform: "translateX(-50%)",
    color: fightNum === 2 ? "#8B0000" : "#ff0000",
    fontSize: "1.2rem",
    fontFamily: "'Arial Black', sans-serif",
    textShadow:
      fightNum === 2
        ? "0 0 10px rgba(139,0,0,0.8)"
        : "0 0 10px rgba(255,0,0,0.8)",
    textAlign: "center",
  });
  hud.innerHTML = `
    <div>STAGE ${fightNum} — ${bossName.toUpperCase()}</div>
    <div style="font-size: 0.9rem; margin-top: 5px; color: #ff9900;">ROUND ${currentRound}/${maxRounds}</div>
    <div id="round-wins" style="font-size: 0.8rem; margin-top: 5px;">
      <span style="color: #00aaff;">●</span> ${playerWins} - ${enemyWins} <span style="color: #ff4400;">●</span>
    </div>
  `;
  uiLayer.appendChild(hud);
}

function showFightIntro(fightNum, enemyName, callback) {
  const overlay = document.createElement("div");
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    background: "rgba(0,0,0,0.95)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    zIndex: "9999",
  });

  const stageColor = fightNum === 2 ? "#8B0000" : "#ff0000";
  const vs = document.createElement("div");
  vs.innerHTML = `
    <div style="font-size: 1.2rem; color: #666; margin-bottom: 10px; letter-spacing: 5px;">STAGE ${fightNum}</div>
    <div style="font-size: 2rem; color: #00aaff; margin-bottom: 20px;">${
      loadGameConfig()?.character?.name || "PLAYER"
    }</div>
    <div style="font-size: 4rem; color: ${stageColor}; animation: pulse 0.5s infinite;" class="vs-text">VS</div>
    <div style="font-size: 2rem; color: ${stageColor}; margin-top: 20px;">${enemyName.toUpperCase()}</div>
  `;
  vs.style.textAlign = "center";
  vs.style.fontFamily = "'Arial Black', sans-serif";

  overlay.appendChild(vs);
  document.body.appendChild(overlay);

  setTimeout(() => {
    overlay.style.transition = "opacity 0.5s";
    overlay.style.opacity = "0";
    setTimeout(() => {
      overlay.remove();
      callback();
    }, 500);
  }, 2500);
}

function updateScale() {
  if (!root) return;
  const scaleX = root.offsetWidth / BASE_WIDTH;
  const scaleY = root.offsetHeight / BASE_HEIGHT;
  const scale = Math.min(scaleX, scaleY);
  [bgLayer, entitiesLayer, uiLayer].forEach((l) => {
    if (l) l.style.transform = `scale(${scale})`;
  });
}

function update(dt) {
  if (gameState !== "playing") return;

  player.update(dt, input, enemy);
  enemy.update(dt, input, player);

  // Update input state AFTER reading (for justPressed tracking)
  input.update();

  // Reset hit flags each frame
  hitRegistered.player = false;
  hitRegistered.enemy = false;

  // Check player attack hitting enemy
  if (player.isAttackHitting(enemy) && !hitRegistered.player) {
    const damageResult = enemy.takeDamage(player.attackBox.damage, player);
    const damage =
      typeof damageResult === "object" ? damageResult.damage : damageResult;

    // Always register the hit to prevent multi-hit on same attack
    hitRegistered.player = true;

    if (damage > 0) {
      totalScore += damage * 10;
      showHitEffect(enemy);
    }

    // Handle defense feedback
    if (typeof damageResult === "object") {
      if (damageResult.blocked) {
        showBlockEffect(enemy, damageResult.perfectBlock);
        if (damageResult.perfectBlock && defenseScreenEffects) {
          defenseScreenEffects.triggerEffect("perfect_block");
        }
        if (damageResult.guardBroken && defenseScreenEffects) {
          defenseScreenEffects.triggerEffect("guard_break");
        }
      }
      if (damageResult.parried) {
        showParryEffect(enemy);
        if (defenseScreenEffects) {
          defenseScreenEffects.triggerEffect("parry");
        }
      }
    }
  }

  // Check enemy attack hitting player
  if (enemy.isAttackHitting(player) && !hitRegistered.enemy) {
    const damageResult = player.takeDamage(enemy.attackBox.damage, enemy);
    const damage =
      typeof damageResult === "object" ? damageResult.damage : damageResult;

    // Always register the hit to prevent multi-hit on same attack
    hitRegistered.enemy = true;

    if (damage > 0) {
      showHitEffect(player);
    }

    // Handle defense feedback
    if (typeof damageResult === "object") {
      if (damageResult.blocked) {
        showBlockEffect(player, damageResult.perfectBlock);
        if (damageResult.perfectBlock && defenseScreenEffects) {
          defenseScreenEffects.triggerEffect("perfect_block");
        }
        if (damageResult.guardBroken && defenseScreenEffects) {
          defenseScreenEffects.triggerEffect("guard_break");
        }
      }
      if (damageResult.parried) {
        showParryEffect(player);
        if (defenseScreenEffects) {
          defenseScreenEffects.triggerEffect("parry");
        }
      }
    }
  }

  // Update health bars
  updateHealthBars();

  // Update defense HUD
  updateDefenseHUD();

  // Check win/lose
  if (player.health <= 0) {
    gameState = "ended";
    engine.pause();
    enemyWins++;
    handleRoundEnd(false);
  } else if (enemy.health <= 0) {
    gameState = "ended";
    engine.pause();
    playerWins++;
    totalScore += 500;
    handleRoundEnd(true);
  }
}

// Handle round end - check if fight is over or continue to next round
function handleRoundEnd(playerWon) {
  const winsNeeded = Math.ceil(maxRounds / 2); // Need 2 wins in best of 3

  if (playerWins >= winsNeeded) {
    // Player wins the fight
    totalScore += 1000;
    showVictory();
  } else if (enemyWins >= winsNeeded) {
    // Enemy wins the fight
    showDefeat();
  } else {
    // Continue to next round
    currentRound++;
    showRoundEnd(playerWon);
  }
}

// Show round end screen and start next round
function showRoundEnd(playerWon) {
  const overlay = document.createElement("div");
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    background: "rgba(0,0,0,0.9)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    zIndex: "9999",
  });

  const resultColor = playerWon ? "#00ff00" : "#ff0000";
  const resultText = playerWon ? "YOU WIN" : "YOU LOSE";

  overlay.innerHTML = `
    <div style="font-size: 3rem; color: ${resultColor}; font-family: 'Arial Black', sans-serif; margin-bottom: 20px; text-shadow: 0 0 20px ${resultColor};">
      ${resultText}
    </div>
    <div style="font-size: 1.5rem; color: #fff; font-family: 'Arial Black', sans-serif; margin-bottom: 10px;">
      ROUND ${currentRound - 1}
    </div>
    <div style="font-size: 1.2rem; color: #ff9900; font-family: 'Arial', sans-serif;">
      Score: ${playerWins} - ${enemyWins}
    </div>
    <div style="font-size: 1rem; color: #888; margin-top: 20px;">
      Next round starting...
    </div>
  `;

  document.body.appendChild(overlay);

  setTimeout(() => {
    overlay.style.transition = "opacity 0.5s";
    overlay.style.opacity = "0";
    setTimeout(() => {
      overlay.remove();
      startNextRound();
    }, 500);
  }, 2000);
}

// Start the next round
function startNextRound() {
  // Reset fighters
  player.reset(150);
  enemy.reset(680);

  // Update HUD
  updateRoundHUD();

  // Resume game
  gameState = "playing";
  engine.resume();
}

// Update the round display in HUD
function updateRoundHUD() {
  const roundWins = document.getElementById("round-wins");
  if (roundWins) {
    roundWins.innerHTML = `<span style="color: #00aaff;">●</span> ${playerWins} - ${enemyWins} <span style="color: #ff4400;">●</span>`;
  }
  const hud = document.getElementById("fight-hud");
  if (hud) {
    const roundDiv = hud.querySelector("div:nth-child(2)");
    if (roundDiv) {
      roundDiv.textContent = `ROUND ${currentRound}/${maxRounds}`;
    }
  }
}

function showHitEffect(fighter) {
  if (fighter.el) {
    const body = fighter.el.querySelector(".fighter-body");
    if (body) {
      body.classList.add("hit-flash");
      setTimeout(() => body.classList.remove("hit-flash"), 300);
    } else {
      fighter.el.classList.add("hit-flash");
      setTimeout(() => fighter.el.classList.remove("hit-flash"), 300);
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

function showParryEffect(fighter) {
  if (fighter.el) {
    fighter.el.classList.add("parry-flash");
    setTimeout(() => fighter.el.classList.remove("parry-flash"), 200);
  }
}

function updateHealthBars() {
  if (playerHealthBar) {
    const playerHealthPercent = Math.max(0, player.health);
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
    enemyHealthBar.style.width = Math.max(0, enemy.health) + "%";
  }
}

function updateDefenseHUD() {
  // Update player defense HUD
  if (playerDefenseHUD && player.defenseSystem) {
    playerDefenseHUD.update(player.defenseSystem);
    updateFighterDefenseVisuals(player);
  }

  // Update enemy defense HUD
  if (enemyDefenseHUD && enemy.defenseSystem) {
    enemyDefenseHUD.update(enemy.defenseSystem);
    updateFighterDefenseVisuals(enemy);
  }
}

function updateFighterDefenseVisuals(fighter) {
  if (!fighter || !fighter.el || !fighter.defenseSystem) return;

  const ds = fighter.defenseSystem;

  // Toggle visual classes based on defense state
  fighter.el.classList.toggle("invincible", ds.isInvincible);
  fighter.el.classList.toggle("guard-broken", ds.isGuardBroken);

  // Perfect block flash
  if (ds.perfectBlockFlashTimer > 0) {
    fighter.el.classList.add("perfect-block-flash");
  } else {
    fighter.el.classList.remove("perfect-block-flash");
  }
}

function render() {
  player.render(false);
  enemy.render(false);
}

function showVictory() {
  const fightConfig = fights[currentFight];

  setTimeout(() => {
    if (fightConfig.victoryScene === "coming-soon") {
      // Show Coming Soon screen for Stage 2 victory
      showComingSoon();
    } else {
      // Return to story scenes
      document.getElementById("fight-container").classList.remove("active");
      document.getElementById("story-container").style.display = "flex";
      goToScene(fightConfig.victoryScene);
    }
  }, 1500);
}

function showComingSoon() {
  const overlay = document.createElement("div");
  overlay.className = "coming-soon-screen";

  overlay.innerHTML = `
    <h1 class="coming-soon-title">COMING SOON</h1>
    <p class="coming-soon-text">The story continues...</p>
    <p style="color: #444; font-size: 0.9rem; margin-bottom: 40px;">Stage 3 and the final chapter are under development.</p>
    <button class="continue-btn" onclick="window.location.href='home.html'" style="margin-top: 20px;">
      🏠 RETURN TO MENU
    </button>
  `;

  document.body.appendChild(overlay);
}

function showDefeat() {
  const fightConfig = fights[currentFight];

  const overlay = document.createElement("div");
  overlay.className = "result-screen";
  overlay.id = "defeat-overlay";

  overlay.innerHTML = `
    <div class="result-title failed">DEFEATED</div>
    <div class="result-subtitle">Your programming life has ended.</div>
    <div style="font-size: 1.2rem; color: #888; margin-bottom: 20px;">
      Final Score: ${playerWins} - ${enemyWins}
    </div>
    <div class="dialog-box enemy-dialog" style="max-width: 600px; margin-bottom: 40px;">
      <span class="dialog-speaker enemy-speaker">${fightConfig.name.toUpperCase()}</span>
      <p class="story-text" style="margin: 0; text-align: left; font-size: 1.1rem;">
        "${fightConfig.defeatMessage}"
      </p>
    </div>
    <button class="continue-btn danger" id="retry-fight-btn" style="margin-bottom: 15px;">
      ⚔️ RETRY FIGHT
    </button>
    <button class="continue-btn withdraw" id="back-to-menu-btn">
      🏠 MAIN MENU
    </button>
  `;

  document.body.appendChild(overlay);

  // Add event listeners
  document
    .getElementById("retry-fight-btn")
    .addEventListener("click", retryFight);
  document.getElementById("back-to-menu-btn").addEventListener("click", () => {
    window.location.href = "home.html";
  });
}

// Retry the current fight from the beginning
function retryFight() {
  // Remove defeat overlay
  const overlay = document.getElementById("defeat-overlay");
  if (overlay) overlay.remove();

  // Reset round counters
  currentRound = 1;
  playerWins = 0;
  enemyWins = 0;

  // Clear the game container
  const gameEl = document.getElementById("game");
  if (gameEl) gameEl.innerHTML = "";

  // Remove event listeners
  window.removeEventListener("keydown", handleKeyDown);

  // Reinitialize the fight
  initFight(currentFight);
}

// Export functions for global access
window.goToScene = goToScene;
window.withdrawStory = withdrawStory;
window.retreatToMenu = retreatToMenu;
window.startFight = startFight;
