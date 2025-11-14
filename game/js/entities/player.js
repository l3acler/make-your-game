// js/entities/player.js
import { Fighter } from "./fighter.js";

const PLAYER_SPEED = 300; // pixels per second

export class Player extends Fighter {
    constructor(config) {
        super(config);
        this.controls = config.controls;
        this.isAttacking = false;
        this.attackCooldown = 0;
    }

    update(dt, input, opponent) {
        // Player keyboard controls
        if (input?.isDown("ArrowLeft") || input?.isDown("KeyA")) {
            this.position.x -= PLAYER_SPEED * dt;
            this.facing = -1; // Face left
        }
        if (input?.isDown("ArrowRight") || input?.isDown("KeyD")) {
            this.position.x += PLAYER_SPEED * dt;
            this.facing = 1; // Face right
        }

        // Jump
        if ((input?.isDown("ArrowUp") || input?.isDown("KeyW")) && this.is_on_ground) {
            this.velocity.y = this.jump_strength;
            this.is_on_ground = false;
        }

        // Attack (Space key, with cooldown)
        if (this.attackCooldown > 0) {
            this.attackCooldown -= dt;
        }

        if (input?.isDown("Space") && this.attackCooldown <= 0 && !this.isAttacking) {
            this.attack();
            this.isAttacking = true;
            this.attackCooldown = 0.5; // 500ms cooldown between attacks

            // Reset attack flag after attack duration
            setTimeout(() => {
                this.isAttacking = false;
            }, 200);
        }

        // Apply shared physics (gravity, ground collision, clamping)
        super.update(dt, input, opponent);
    }
}
