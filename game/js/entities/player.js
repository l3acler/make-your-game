// js/entities/player.js
import { Fighter } from "./fighter.js";

const PLAYER_SPEED = 300; // pixels per second

export class Player extends Fighter {
    constructor(config) {
        super(config);
        this.controls = config.controls;
    }

    update(dt, input, opponent) {
        // Player keyboard controls
        if (input?.isDown("ArrowLeft") || input?.isDown("KeyA")) {
            this.position.x -= PLAYER_SPEED * dt;
        }
        if (input?.isDown("ArrowRight") || input?.isDown("KeyD")) {
            this.position.x += PLAYER_SPEED * dt;
        }

        // Jump
        if ((input?.isDown("ArrowUp") || input?.isDown("KeyW") || input?.isDown("Space")) && this.is_on_ground) {
            this.velocity.y = this.jump_strength;
            this.is_on_ground = false;
        }

        // Apply shared physics (gravity, ground collision, clamping)
        super.update(dt, input, opponent);

        // Add special move logic, attacks, etc. here
    }
}
