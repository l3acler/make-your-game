export class Input {
  constructor() {
    this.keys = {};
    this.previousKeys = {};
    this.justPressedKeys = {};

    window.addEventListener("keydown", (e) => {
      // Track if this is a new press
      if (!this.keys[e.code]) {
        this.justPressedKeys[e.code] = true;
      }
      this.keys[e.code] = true;
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });
  }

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

  update() {
    // Store previous state for justPressed/justReleased detection
    this.previousKeys = { ...this.keys };
    // Clear just pressed keys after each frame
    this.justPressedKeys = {};
  }
}
