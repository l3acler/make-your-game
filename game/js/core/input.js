

// Simple input handler to track keyboard state
export class Input {
  //! Initialize input state
  constructor() {
    // Key states
    this.keys = {};
    this.previousKeys = {};
    this.justPressedKeys = {};

    // Set up event listeners
    window.addEventListener("keydown", (e) => {
      // Track if this is a new press
      if (!this.keys[e.code]) {
        this.justPressedKeys[e.code] = true;
      }
      // Mark key as down
      this.keys[e.code] = true;
    });

    // Key up event
    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });
  }
  
// Check if key is currently down
  isDown(key) {
    return !!this.keys[key];
  }

  // Alias for isDown
  isPressed(key) {
    return !!this.keys[key];
  }

  // Returns true only on the first frame the key is pressed
  justPressed(key) {
    return !!this.justPressedKeys[key];
  }

  // Returns true only on the first frame the key is released
  justReleased(key) {
    return !this.keys[key] && this.previousKeys[key];
  }

  // Update input state (to be called each frame)
  update() {
    // Store previous state for justPressed/justReleased detection
    this.previousKeys = { ...this.keys };
    // Clear just pressed keys after each frame
    this.justPressedKeys = {};
  }
}
