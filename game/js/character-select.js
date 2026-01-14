// Character Selection System
class CharacterSelect {

  //* Initialize character select system
  constructor() {
    // Selected character and mode
    this.selectedCharacter = null;
    this.selectedMode = null;
    this.selectedMap = "random"; // Default to random map
    // DOM elements
    this.characterSlots = document.querySelectorAll(".character-slot");
    this.modeOptions = document.querySelectorAll(".mode-option");
    this.startButton = document.getElementById("start-game");
    this.mapSelection = document.getElementById("map-selection");
    this.mapOptions = document.querySelectorAll(".map-option");
    // Preview elements
    this.previewImg = document.getElementById("preview-img");
    this.characterTitle = document.getElementById("character-title");
    this.placeholderText = document.querySelector(".placeholder-text");

    // Stats elements
    this.statStrength = document.getElementById("stat-strength");
    this.statSpeed = document.getElementById("stat-speed");
    this.statDefense = document.getElementById("stat-defense");

    // Initialize event listeners
    this.init();
  }


  // Set up event listeners (initialization)
  init() {

    //? Add click listeners to character slots
    this.characterSlots.forEach((slot) => {
      slot.addEventListener("click", () => this.selectCharacter(slot));
    });

    //? Add click listeners to game modes
    this.modeOptions.forEach((option) => {
      option.addEventListener("click", () => this.selectMode(option));
    });

    //? Add click listeners to map options
    this.mapOptions.forEach((option) => {
      option.addEventListener("click", () => this.selectMap(option));
    });

    // Start button listener (disabled for now)
    this.startButton.addEventListener("click", () => this.startGame());

    // Add hover effects
    this.addHoverEffects();
  }

  //* Handle character selection
  selectCharacter(slot) {
    const characterId = slot.getAttribute("data-character");

    // Check if slot is locked
    if (slot.querySelector(".slot-locked")) {
      this.showLockedMessage();
      return;
    }

    // Remove previous selection
    this.characterSlots.forEach((s) => s.classList.remove("selected"));

    // Add selection to clicked slot
    slot.classList.add("selected");
    this.selectedCharacter = characterId;

    // Update preview with character data
    this.updatePreview(slot);

    // Check if can enable start button
    this.updateStartButton();
  }

  //* Handle game mode selection *//
  selectMode(option) {
    const mode = option.getAttribute("data-mode");

    // Remove previous selection
    this.modeOptions.forEach((m) => m.classList.remove("selected"));

    // Add selection to clicked option
    option.classList.add("selected");
    this.selectedMode = mode;

    // Show/hide map selection based on mode
    if (mode === "arcade" || mode === "training") {
      this.mapSelection.style.display = "block";
    } else {
      this.mapSelection.style.display = "none";
    }

    // Check if can enable start button
    this.updateStartButton();
  }

  //* Handle map selection (Arcade mode only) *//
  selectMap(option) {
    const map = option.getAttribute("data-map");

    // Remove previous selection
    this.mapOptions.forEach((m) => m.classList.remove("selected"));

    // Add selection to clicked option
    option.classList.add("selected");
    this.selectedMap = map;
  }


  //* Update character preview panel
  updatePreview(slot) {
    // Get character data from slot
    const characterId = slot.getAttribute("data-character");
    const characterName =
      slot.getAttribute("data-name") || `CHARACTER ${characterId}`;
    const characterImg = slot.querySelector("img");

    // Update character title
    this.characterTitle.textContent = characterName.toUpperCase();

    // Show character image if available
    if (characterImg) {
      this.previewImg.src = characterImg.src;
      this.previewImg.style.display = "block";
      this.placeholderText.style.display = "none";

      
    } else {
      // No image - show placeholder text
      this.previewImg.style.display = "none";
      this.placeholderText.style.display = "block";
      this.placeholderText.textContent = characterId;
    }

    // Get stats from data attributes or use defaults
    const strength =
      parseInt(slot.getAttribute("data-strength")) ||
      Math.floor(Math.random() * 50) + 50;
    const speed =
      parseInt(slot.getAttribute("data-speed")) ||
      Math.floor(Math.random() * 50) + 50;
    const defense =
      parseInt(slot.getAttribute("data-defense")) ||
      Math.floor(Math.random() * 50) + 50;

    // Animate stats bars
    this.animateStat(this.statStrength, strength);
    this.animateStat(this.statSpeed, speed);
    this.animateStat(this.statDefense, defense);
  }
// Animate stat bar to new value
  animateStat(element, value) {
    setTimeout(() => {
      element.style.width = value + "%";
    }, 100);
  }

  //* Enable or disable start button based on selections
  updateStartButton() {
    // Enable start button only if both character and mode are selected
    if (this.selectedCharacter && this.selectedMode) {
      this.startButton.disabled = false;
      this.startButton.querySelector(".button-subtitle").textContent =
        "PRESS TO BEGIN";
    } else {
      // Disable start button if selections are incomplete
      this.startButton.disabled = true;
      this.startButton.querySelector(".button-subtitle").textContent =
        "(Select character and mode)";
    }
  }


  //* Display locked character message
  showLockedMessage() {
    // Create a temporary message
    const message = document.createElement("div");
    message.textContent = "CHARACTER LOCKED - COMING SOON!";
    message.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(255, 0, 0, 0.9);
            color: white;
            padding: 20px 40px;
            border-radius: 10px;
            font-size: 1.5rem;
            letter-spacing: 2px;
            border: 3px solid #ff6666;
            box-shadow: 0 0 30px rgba(255, 0, 0, 0.8);
            z-index: 1000;
            animation: pulse 0.5s ease-in-out;
        `;

        // Append message to body
    document.body.appendChild(message);

    // Remove message after 2 seconds
    setTimeout(() => {
      message.remove();
    }, 2000);
  }

  addHoverEffects() {
    // Add sound effects or additional visual feedback on hover
    this.characterSlots.forEach((slot) => {
      slot.addEventListener("mouseenter", () => {
        if (!slot.querySelector(".slot-locked")) {
          // Add glow effect or sound here
        }
      });
    });

    const hoverSound = new Audio("./assets/audio/rollover1.mp3");
    this.modeOptions.forEach((option) => {
      option.addEventListener("mouseenter", () => {
        //? Add hover sound effect here
        hoverSound.currentTime = 0;
        hoverSound.play();
      });
    });
  }

  //! Start the game with selected options
  startGame() {
    // Ensure both character and mode are selected
    if (!this.selectedCharacter || !this.selectedMode) return;

    // Get difficulty and rounds settings
    const difficulty = document.getElementById("difficulty").value;
    const rounds = document.getElementById("rounds").value;

    // Get selected character data
    const selectedSlot = document.querySelector(
      `.character-slot[data-character="${this.selectedCharacter}"]`
    );
    
    // Prepare character data
    const characterData = {
      id: this.selectedCharacter,
      name:
        selectedSlot.getAttribute("data-name") ||
        `Character ${this.selectedCharacter}`,
      strength: selectedSlot.getAttribute("data-strength") || 70,
      speed: selectedSlot.getAttribute("data-speed") || 70,
      defense: selectedSlot.getAttribute("data-defense") || 70,
      image: selectedSlot.querySelector("img")?.src || "",
    };

    // Store game configuration in sessionStorage
    const gameConfig = {
      character: characterData,
      mode: this.selectedMode,
      difficulty: difficulty,
      rounds: rounds,
      map: this.selectedMap, // Include selected map
      timestamp: Date.now(),
    };

    // Save to sessionStorage
    sessionStorage.setItem("gameConfig", JSON.stringify(gameConfig));

    console.log("Starting game with:", gameConfig);

    // Show loading message
    const loadingMessage = document.createElement("div");
    loadingMessage.textContent = "LOADING...";
    loadingMessage.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(255, 153, 0, 0.9);
            color: black;
            padding: 30px 60px;
            border-radius: 10px;
            font-size: 2rem;
            letter-spacing: 3px;
            border: 3px solid #ffcc00;
            box-shadow: 0 0 30px rgba(255, 153, 0, 0.8);
            z-index: 1000;
            font-weight: bold;
        `;

    document.body.appendChild(loadingMessage);

    // Transition to game after loading animation
    setTimeout(() => {
      if (this.selectedMode === "arcade") {
        window.location.href = "index.html";
      } else if (this.selectedMode === "story") {
        window.location.href = "story.html";
      } else if (this.selectedMode === "tower") {
        // Tower mode - climb the tower!
        window.location.href = "tower.html";
      } else if (this.selectedMode === "training") {
        // Training mode - go to game with easy settings
        gameConfig.difficulty = "easy";
        gameConfig.mode = "training";
        sessionStorage.setItem("gameConfig", JSON.stringify(gameConfig));
        window.location.href = "index.html";
      } else if (this.selectedMode === "versus") {
        // Versus mode coming soon
        loadingMessage.textContent = "VERSUS MODE COMING SOON!";
        setTimeout(() => {
          loadingMessage.remove();
        }, 2000);
      } else {
        loadingMessage.textContent = `${this.selectedMode.toUpperCase()} MODE COMING SOON!`;
        setTimeout(() => {
          loadingMessage.remove();
        }, 2000);
      }
    }, 1000);
  }
}

// Initialize character select when page loads
document.addEventListener("DOMContentLoaded", () => {
  // Create character select instance
  new CharacterSelect();

  // Add CSS animation for pulse effect
  const style = document.createElement("style");
  style.textContent = `
        @keyframes pulse {
            0%, 100% { transform: translate(-50%, -50%) scale(1); }
            50% { transform: translate(-50%, -50%) scale(1.05); }
        }
    `;
  document.head.appendChild(style);
});
