// js/entities/training-dummy.js
import { Fighter } from "./fighter.js";

export class TrainingDummy extends Fighter {
  constructor(config) {
    super({
      name: config.name || "Training Dummy",
      x: config.x ?? 0,
      y: config.y ?? 400,
      characterType: config.characterType || "dummy",
      color: config.color || "#ff4400",
      strength: 0,
      speed: 0,
      defense: 0,
      facing: config.facing || -1,
    });

    this.fixedX = this.position.x;
    this.fixedFacing = config.facing;
  }

  update(dt, input, opponent) {
    // Dummy should never act
    this.isMoving = false;
    this.isCrouching = false;
    this.isBlocking = false;
    this.blockHeld = false;

    // Run base physics/animation (including hurt flashes)
    super.update(dt, input, opponent);

    // Keep dummy planted in the middle (no pushback/knockback movement)
    this.position.x = this.fixedX;
    this.velocity.x = 0;

    // Ensure dummy never attacks
    this.isAttacking = false;
    this.attackBox.active = false;

    // Optionally keep facing fixed if provided
    if (typeof this.fixedFacing === "number") {
      this.facing = this.fixedFacing;
    }
  }

  takeDamage(amount, attacker, attackInfo = null) {
    const result = super.takeDamage(amount, attacker, attackInfo);

    // Never lose health in training mode (avoid KO/round end)
    this.health = this.maxHealth;

    return result;
  }
}
