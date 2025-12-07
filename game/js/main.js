// js/main.js
import { Engine } from "./core/engine.js";
import { Input } from "./core/input.js";
import { Player } from "./entities/player.js";
import { Enemy } from "./entities/enemy.js";

let engine, input, player, enemy;
// ...existing code...
let gameState = "playing"; // or "paused", "ko"

// New DOM-based rendering elements (replace canvas usage)
let root, bgLayer, entitiesLayer, uiLayer;
let playerEl, enemyEl;
let overlayEl, btnContinue, btnRestart;
let hudEl, timeEl, scoreEl, livesEl;
let playerHealthBar, enemyHealthBar;

// Simple metrics
let startTime = 0;
let pauseStartedAt = 0;
let pausedDuration = 0;
let score = 0;

// Game base dimensions (internal coordinate system)
const BASE_WIDTH = 960;
const BASE_HEIGHT = 540;

// Load game configuration from sessionStorage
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
  // Load game configuration from character select
  const gameConfig = loadGameConfig();

  // Replace a possible <canvas id="game"> with a <div id="game">, or reuse existing div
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

  // Setup root/layers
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

  // Add background styling to bgLayer
  Object.assign(bgLayer.style, {
    backgroundImage: "url('assets/backgroond.png')", // Change to your background image path
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  });

  root.appendChild(bgLayer);
  root.appendChild(entitiesLayer);
  root.appendChild(uiLayer);

  // Scale layers to match container size
  updateScale();
  window.addEventListener("resize", updateScale);

  input = new Input();

  // Use character data if available from character select
  const playerConfig =
    gameConfig && gameConfig.character
      ? {
          name: gameConfig.character.name || "Player",
          x: 150,
          color: "none",
          spriteSheet: "assets/melvis-Sheet.png",
          spriteWidth: 32,
          spriteHeight: 64,
          frameCount: 2,
          frameDuration: 0.5,
          strength: parseInt(gameConfig.character.strength) || 70,
          speed: parseInt(gameConfig.character.speed) || 70,
          defense: parseInt(gameConfig.character.defense) || 70,
        }
      : {
          name: "Player",
          x: 150,
          color: "none",
          spriteSheet: "assets/melvis-Sheet.png",
          spriteWidth: 32,
          spriteHeight: 64,
          frameCount: 2,
          frameDuration: 0.5,
        };

  player = new Player(playerConfig);
  enemy = new Enemy({ name: "Enemy", x: 650, color: "orange" });

  // Create DOM representations of entities
  playerEl = createEntityEl(player.color || "cyan");
  enemyEl = createEntityEl(enemy.color || "orange");
  entitiesLayer.appendChild(playerEl);
  entitiesLayer.appendChild(enemyEl);
  // Attach DOM nodes to entities so they can render themselves
  player.attach(playerEl);
  enemy.attach(enemyEl);

  // HUD (Timer, Score, Lives) - Centered between health bars
  hudEl = document.createElement("div");
  Object.assign(hudEl.style, {
    position: "absolute",
    top: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    color: "#fff",
    font: "14px/1.2 Arial, sans-serif",
    background: "rgba(0,0,0,0.3)",
    padding: "6px 8px",
    borderRadius: "4px",
    pointerEvents: "none",
  });
  timeEl = document.createElement("div");
  scoreEl = document.createElement("div");
  livesEl = document.createElement("div");
  hudEl.appendChild(timeEl);
  hudEl.appendChild(scoreEl);
  hudEl.appendChild(livesEl);
  uiLayer.appendChild(hudEl);

  // Health bars
  createHealthBars();

  // Overlay (Pause/KO menu)
  overlayEl = document.createElement("div");
  Object.assign(overlayEl.style, {
    position: "absolute",
    inset: "0 0 0 0",
    background: "rgba(0,0,0,0.5)",
    display: "none",
    alignItems: "center",
    justifyContent: "center",
    zIndex: "10",
  });
  const panel = document.createElement("div");
  Object.assign(panel.style, {
    background: "#222",
    color: "#fff",
    padding: "16px",
    borderRadius: "8px",
    minWidth: "200px",
    textAlign: "center",
    boxShadow: "0 6px 18px rgba(0,0,0,0.5)",
  });
  const title = document.createElement("div");
  title.textContent = "Paused";
  title.style.marginBottom = "12px";
  title.style.font = "bold 16px Arial, sans-serif";
  btnContinue = document.createElement("button");
  btnContinue.textContent = "Continue";
  btnContinue.style.margin = "0 6px";
  btnContinue.addEventListener("click", resumeGame);
  btnRestart = document.createElement("button");
  btnRestart.textContent = "Restart";
  btnRestart.style.margin = "0 6px";
  btnRestart.addEventListener("click", restartGame);
  const btnMenu = document.createElement("button");
  btnMenu.textContent = "Main Menu";
  btnMenu.style.margin = "0 6px";
  btnMenu.addEventListener("click", () => {
    window.location.href = "home.html";
  });
  panel.appendChild(title);
  panel.appendChild(btnContinue);
  panel.appendChild(btnRestart);
  panel.appendChild(btnMenu);
  overlayEl.appendChild(panel);
  uiLayer.appendChild(overlayEl);

  engine = new Engine(update, render);

  // Show character intro if coming from character select
  if (gameConfig && gameConfig.mode === "arcade") {
    showCharacterIntro(gameConfig.character, () => {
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

function update(dt) {
  if (gameState === "paused") return;
  // console.log("Main update");
  input.update();
  player.update(dt, input, enemy);
  enemy.update(dt, input, player);

  // Check attack collisions
  if (player.isAttackHitting(enemy)) {
    enemy.health -= 10;
    score += 50; // Bonus score for landing a hit
    console.log(`Player hit enemy! Enemy health: ${enemy.health}`);
  }

  if (enemy.isAttackHitting(player)) {
    player.health -= 10;
    console.log(`Enemy hit player! Player health: ${player.health}`);
  }

  // Score over time (example). Keep it cheap to avoid jank.
  // score += dt * 10;

  // HUD updates
  const elapsed = performance.now() - startTime - pausedDuration;
  // timeEl.textContent = `Time: ${formatTime(elapsed)}`;
  scoreEl.textContent = `Score: ${Math.floor(score)}`;
  const lives =
    typeof player.lives !== "undefined"
      ? player.lives
      : player.health > 0
      ? 1
      : 0;
  livesEl.textContent = `Lives: ${lives}`;

  // Update health display
  updateHealthBars();

  // KO logic
  if (player.health <= 0 || enemy.health <= 0) {
    gameState = "ko";
    const playerWon = player.health > 0;
    showGameOverScreen(playerWon);
    engine.pause();
  }
}

function render() {
  // Let entities update their DOM transforms
  // Set to true to show hitboxes for debugging
  player.render(true);
  enemy.render(true);
}

function togglePause() {
  if (gameState === "paused") resumeGame();
  else pauseGame();
}

function pauseGame() {
  if (gameState !== "playing") return;
  gameState = "paused";
  pauseStartedAt = performance.now();
  showOverlay("Paused");
  engine.pause();
}

function resumeGame() {
  if (gameState !== "paused") return;
  gameState = "playing";
  pausedDuration += performance.now() - pauseStartedAt;
  hideOverlay();
  engine.resume();
}

function restartGame() {
  player.health = 100;
  enemy.health = 100;
  score = 0;
  startTime = performance.now();
  pausedDuration = 0;
  gameState = "playing";
  hideOverlay();
  engine.resume();
}

// Helpers
function createEntityEl(color) {
  const el = document.createElement("div");
  Object.assign(el.style, {
    position: "absolute",
    width: "40px",
    height: "40px",
    background: color,
    borderRadius: "6px",
    willChange: "transform",
  });
  return el;
}

function formatTime(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function showOverlay(titleText) {
  overlayEl.style.display = "flex";
  overlayEl.querySelector("div > div").textContent = titleText || "Paused";
  // Hide Continue on KO
  const isKO = titleText === "KO";
  btnContinue.style.display = isKO ? "none" : "inline-block";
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
