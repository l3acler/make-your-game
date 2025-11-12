export class Input {
    constructor() {
        this.keys = {};

        window.addEventListener("keydown", e => {
            this.keys[e.code] = true;
        });

        window.addEventListener("keyup", e => {
            this.keys[e.code] = false;
        });
    }

    isDown(key) {
        return !!this.keys[key];
    }

    update() {
        // If you want to track key just-pressed / just-released, do it here.
    }
}
