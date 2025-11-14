// js/entities/enemy.js
import { Fighter } from "./fighter.js";

const ENEMY_SPEED = 100; // pixels per second

export class Enemy extends Fighter {
    constructor(config) {
        super(config);
    }

    update(dt, input, opponent) {
        // Simple AI: move toward player (with some spacing)
        const spacing = this.width + opponent.width / 2;

        if (opponent.position.x > this.position.x + spacing) {
            this.position.x += ENEMY_SPEED * dt;
            this.facing = 1; // Face right
        }
        if (opponent.position.x < this.position.x - spacing) {
            this.position.x -= ENEMY_SPEED * dt;
            this.facing = -1; // Face left
        }

        // Apply shared physics (gravity, ground collision, clamping)
        super.update(dt, input, opponent);

        // Add AI attack logic here
    }
}
