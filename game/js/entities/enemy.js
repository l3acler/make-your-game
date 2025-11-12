// js/entities/enemy.js
import { Fighter } from "./fighter.js";

export class Enemy extends Fighter {
    constructor(config) {
        super(config);
    }

    update(dt, input, opponent) {
        // Simple AI: move toward player
        if (opponent.position.x > this.position.x + opponent.width + opponent.width / 2) this.position.x += 100 * dt;
        if (opponent.position.x < this.position.x - opponent.width - opponent.width / 2) this.position.x -= 100 * dt;
    }
}
