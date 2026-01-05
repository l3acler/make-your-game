// js/entities/player.js
import { Fighter, FIGHTER_STATES } from "./fighter.js";

export class Player extends Fighter {
  constructor(config) {
    super(config);
    this.controls = config.controls || {
      left: ["ArrowLeft", "KeyA"],
      right: ["ArrowRight", "KeyD"],
      jump: ["ArrowUp", "KeyW"],
      attack: ["Space", "KeyJ"],
      block: ["ShiftLeft", "KeyK", "ShiftRight"],
    };
    this.moveSpeed = 250 + this.speed * 2; // Base speed + stat bonus
  }

  update(dt, input, opponent) {
    this.isMoving = false;

    // Don't allow movement during hurt state
    if (!this.isHurt && !this.isAttacking) {
      // Movement
      if (this.isKeyDown(input, "left")) {
        this.position.x -= this.moveSpeed * dt;
        this.facing = -1;
        this.isMoving = true;
      }
      if (this.isKeyDown(input, "right")) {
        this.position.x += this.moveSpeed * dt;
        this.facing = 1;
        this.isMoving = true;
      }

      // Jump
      if (this.isKeyDown(input, "jump") && this.is_on_ground) {
        this.velocity.y = this.jump_strength;
        this.is_on_ground = false;
      }

      // Block (hold)
      const blocking = this.isKeyDown(input, "block");
      this.block(blocking);

      // Attack
      if (this.isKeyDown(input, "attack") && !this.isBlocking) {
        this.attack();
      }
    }

    // Call parent update for physics and animation
    super.update(dt, input, opponent);
  }

  isKeyDown(input, action) {
    if (!input) return false;
    const keys = this.controls[action];
    if (!keys) return false;
    return keys.some((key) => input.isDown(key));
  }
}
