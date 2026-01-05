export class Input {
  constructor() {
    this.keys = {};
    this.previousKeys = {};

    window.addEventListener("keydown", (e) => {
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
    return this.keys[key] && !this.previousKeys[key];
  }

  // Returns true only on the first frame the key is released
  justReleased(key) {
    return !this.keys[key] && this.previousKeys[key];
  }

  update() {
    // Store previous state for justPressed/justReleased detection
    this.previousKeys = { ...this.keys };
  }
}
