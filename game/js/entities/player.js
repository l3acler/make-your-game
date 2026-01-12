//todo finsh js/entities/player.js
import { Fighter, FIGHTER_STATES } from "./fighter.js";
import { ATTACK_TYPE, ATTACK_HEIGHT } from "../core/defense-system.js";

// Player class extending Fighter with input handling
export class Player extends Fighter {
  // js/entities/player.js
  constructor(config) {
    super(config);
    this.controls = config.controls || {
      left: ["ArrowLeft", "KeyA"],
      right: ["ArrowRight", "KeyD"],
      jump: ["ArrowUp", "KeyW"],
      attack: ["Space", "KeyJ"],
      heavyAttack: ["KeyU"],
      block: ["ShiftLeft", "KeyK", "ShiftRight"],
      backdash: ["KeyQ"],
      roll: ["KeyE"],
      dodge: ["KeyR"],
    };
    this.moveSpeed = 250 + this.speed * 2; // Base speed + stat bonus
  }

  // Update method to handle input and state changes
  update(dt, input, opponent) {
    this.isMoving = false;

    // Check if stamina is depleted
    const hasStamina = this.stamina > 0;

    // Don't allow actions during hurt, attacking, guard broken, or escape states
    const canAct =
      !this.isHurt &&
      !this.isAttacking &&
      !this.defenseSystem.isGuardBroken &&
      hasStamina;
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

      // Jump
      if (this.isKeyDown(input, "jump") && this.is_on_ground) {
        this.velocity.y = this.jump_strength;
        this.is_on_ground = false;
      }

      // Block (hold)
      const blocking = this.isKeyDown(input, "block");
      this.block(blocking);

      // Attack (different attack types)
      if (!this.isBlocking) {
        if (this.isKeyJustPressed(input, "attack")) {
          this.attack(ATTACK_TYPE.MEDIUM, ATTACK_HEIGHT.MID);
        } else if (this.isKeyJustPressed(input, "heavyAttack")) {
          // Heavy overhead attack
          this.attack(ATTACK_TYPE.HEAVY, ATTACK_HEIGHT.OVERHEAD);
        }
      }

      // Defense options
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

  // Helper methods to check key states
  isKeyDown(input, action) {
    if (!input) return false;
    const keys = this.controls[action];
    if (!keys) return false;
    return keys.some((key) => input.isDown(key));
  }

  // Check if any key for the action was just pressed
  isKeyJustPressed(input, action) {
    if (!input || !input.justPressed) return false;
    const keys = this.controls[action];
    if (!keys) return false;
    return keys.some((key) => input.justPressed(key));
  }
}
