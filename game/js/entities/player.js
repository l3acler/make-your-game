// js/entities/player.js
import { Fighter, FIGHTER_STATES } from "./fighter.js";
import { ATTACK_TYPE, ATTACK_HEIGHT } from "../core/defense-system.js";

export class Player extends Fighter {
  constructor(config) {
    super(config);
    this.controls = config.controls || {
      left: ["ArrowLeft", "KeyA"],
      right: ["ArrowRight", "KeyD"],
      jump: ["ArrowUp", "KeyW"],
      crouch: ["ArrowDown", "KeyS"],
      attack: ["Space", "KeyJ"],
      heavyAttack: ["KeyU"],
      block: ["ShiftLeft", "KeyK", "ShiftRight"],
      parry: ["KeyL"],
      backdash: ["KeyQ"],
      roll: ["KeyE"],
      dodge: ["KeyR"],
    };
    this.moveSpeed = 250 + this.speed * 2; // Base speed + stat bonus
  }

  update(dt, input, opponent) {
    this.isMoving = false;

    // Don't allow actions during hurt, attacking, guard broken, or escape states
    const canAct =
      !this.isHurt && !this.isAttacking && !this.defenseSystem.isGuardBroken;
    const canMove = canAct && !this.defenseSystem.isInEscapeState();

    if (canMove) {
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

      // Crouch
      const crouching = this.isKeyDown(input, "crouch");
      this.isCrouching = crouching;

      // Jump (can't jump while crouching)
      if (this.isKeyDown(input, "jump") && this.is_on_ground && !crouching) {
        this.velocity.y = this.jump_strength;
        this.is_on_ground = false;
      }

      // Block (hold) - includes crouch blocking
      const blocking = this.isKeyDown(input, "block");
      this.block(blocking, crouching);

      // Attack (different attack types)
      if (!this.isBlocking) {
        if (this.isKeyJustPressed(input, "attack")) {
          // Determine attack type based on context
          if (crouching) {
            this.attack(ATTACK_TYPE.LIGHT, ATTACK_HEIGHT.LOW);
          } else {
            this.attack(ATTACK_TYPE.MEDIUM, ATTACK_HEIGHT.MID);
          }
        } else if (this.isKeyJustPressed(input, "heavyAttack")) {
          // Heavy overhead attack
          this.attack(ATTACK_TYPE.HEAVY, ATTACK_HEIGHT.OVERHEAD);
        }
      }

      // Defense options
      if (this.isKeyJustPressed(input, "parry")) {
        this.parry();
      }
      if (this.isKeyJustPressed(input, "backdash")) {
        this.backdash();
      }
      if (this.isKeyJustPressed(input, "roll")) {
        this.roll();
      }
      if (this.isKeyJustPressed(input, "dodge")) {
        this.spotDodge();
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

  isKeyJustPressed(input, action) {
    if (!input || !input.justPressed) return false;
    const keys = this.controls[action];
    if (!keys) return false;
    return keys.some((key) => input.justPressed(key));
  }
}
