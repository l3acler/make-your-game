// js/entities/sprite-player.js
import { SpriteFighter, SPRITE_FIGHTER_STATES } from "./sprite-fighter.js";
import { ATTACK_TYPE, ATTACK_HEIGHT } from "../core/defense-system.js";

export class SpritePlayer extends SpriteFighter {
  constructor(config) {
    super(config);
    this.moveSpeed = 300 + this.speed * 2; // Pixels per second
  }

  handleInput(input, dt) {
    if (!input) return;
    if (this.health <= 0) return;
    if (this.isHurt) return;

    // Can't do much while attacking or in escape states
    if (this.isAttacking || this.defenseSystem.isInEscapeState()) {
      this.isMoving = false;
      return;
    }

    // Can't act if guard broken
    if (this.defenseSystem.isGuardBroken) {
      this.isMoving = false;
      return;
    }

    // Crouch check
    const crouching = input.isDown("KeyS") || input.isDown("ArrowDown");
    this.isCrouching = crouching;

    // Blocking
    if (
      input.isDown("ShiftLeft") ||
      input.isDown("ShiftRight") ||
      input.isDown("KeyK")
    ) {
      this.block(true, crouching);
      this.isMoving = false;
      return;
    } else {
      this.block(false);
    }

    // Defense options (before movement)
    if (input.justPressed("KeyL")) {
      this.parry();
      return;
    }
    if (input.justPressed("KeyQ")) {
      this.backdash();
      return;
    }
    if (input.justPressed("KeyE")) {
      this.roll();
      return;
    }
    if (input.justPressed("KeyR")) {
      this.spotDodge();
      return;
    }

    // Movement - use dt for frame-independent movement
    let moving = false;

    // Left
    if (input.isDown("KeyA") || input.isDown("ArrowLeft")) {
      this.position.x -= this.moveSpeed * dt;
      this.facing = -1;
      moving = true;
    }
    // Right
    if (input.isDown("KeyD") || input.isDown("ArrowRight")) {
      this.position.x += this.moveSpeed * dt;
      this.facing = 1;
      moving = true;
    }

    this.isMoving = moving;

    // Jump (can't jump while crouching)
    if (
      (input.isDown("KeyW") || input.isDown("ArrowUp")) &&
      this.is_on_ground &&
      !crouching
    ) {
      this.velocity.y = this.jump_strength;
      this.is_on_ground = false;
    }

    // Attack - use J key or Space when not jumping
    if (input.justPressed("KeyJ") || input.justPressed("Space")) {
      if (this.is_on_ground) {
        // Determine attack type based on context
        if (crouching) {
          this.attack(ATTACK_TYPE.LIGHT, ATTACK_HEIGHT.LOW);
        } else {
          this.attack(ATTACK_TYPE.MEDIUM, ATTACK_HEIGHT.MID);
        }
      }
    }

    // Heavy attack
    if (input.justPressed("KeyU")) {
      if (this.is_on_ground) {
        this.attack(ATTACK_TYPE.HEAVY, ATTACK_HEIGHT.OVERHEAD);
      }
    }
  }

  update(dt, input, opponent) {
    this.handleInput(input, dt);
    super.update(dt, input, opponent);
  }
}
