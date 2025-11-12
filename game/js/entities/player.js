// js/entities/player.js
import { Fighter } from "./fighter.js";

export class Player extends Fighter {
    constructor(config) {
        super(config);
        this.controls = config.controls;
    }

    update(dt, input, opponent) {
        super.update(dt, input, opponent);
        // Add special move logic, attacks, etc.
    }
}
