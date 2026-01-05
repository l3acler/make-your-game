import { applyGravity } from "../core/physics.js";

// Fighter states
export const FIGHTER_STATES = {
  IDLE: "idle",
  RUNNING: "running",
  JUMPING: "jumping",
  ATTACKING: "attacking",
  HURT: "hurt",
  BLOCKING: "blocking",
  DEAD: "dead",
};

export class Fighter {
  constructor(config) {
    this.name = config.name;
    this.position = { x: config.x ?? 0, y: config.y ?? 300 };
    this.velocity = { x: 0, y: 10 };
    this.width = 128;
    this.height = 200;
    this.color = config.color || "red";
    this.health = 100;
    this.maxHealth = 100;
    this.jump_strength = -15;
    this.is_on_ground = true;

    // Direction: 1 = facing right, -1 = facing left
    this.facing = config.facing || 1;

    // Fighter stats (affects gameplay)
    this.strength = config.strength || 70;
    this.speed = config.speed || 70;
    this.defense = config.defense || 70;

    // Character type for different sprites
    this.characterType = config.characterType || "warrior";

    // State machine
    this.state = FIGHTER_STATES.IDLE;
    this.stateTimer = 0;
    this.isMoving = false;

    // Combat
    this.isAttacking = false;
    this.isBlocking = false;
    this.isHurt = false;
    this.attackCooldown = 0;
    this.hurtCooldown = 0;
    this.blockHeld = false;

    // Animation
    this.currentFrame = 0;
    this.frameTime = 0;
    this.frameDuration = 0.12;
    this.animationFrames = {
      idle: 4,
      run: 4,
      attack: 4,
      hurt: 2,
      block: 1,
    };

    // Hitboxes
    this.hitbox = {
      x: 0,
      y: 0,
      width: this.width * 0.5,
      height: this.height,
    };

    this.attackBox = {
      x: 0,
      y: 0,
      width: 80,
      height: 60,
      active: false,
      damage: 10,
    };

    this.el = null;
  }

  setState(newState) {
    if (this.state !== newState) {
      this.state = newState;
      this.stateTimer = 0;
      this.currentFrame = 0;
      this.frameTime = 0;
    }
  }

  update(dt, input, opponent) {
    // Update timers
    this.stateTimer += dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.hurtCooldown > 0) this.hurtCooldown -= dt;

    // Apply gravity
    applyGravity(this, dt);
    this.position.y += this.velocity.y;

    // Ground collision - place at bottom of visible screen
    const groundY = 540 - this.height - 20; // Bottom of screen with small margin
    if (this.position.y >= groundY) {
      this.position.y = groundY;
      this.velocity.y = 0;
      this.is_on_ground = true;
    }

    // Screen bounds
    this.position.x = Math.max(0, Math.min(960 - this.width, this.position.x));
    this.position.y = Math.max(0, Math.min(540 - this.height, this.position.y));

    // Apply friction to horizontal velocity
    this.velocity.x *= 0.85;

    // Update hitboxes
    this.updateHitbox();

    // Update animation
    this.updateAnimation(dt);

    // Auto-return from hurt state
    if (this.isHurt && this.hurtCooldown <= 0) {
      this.isHurt = false;
      this.setState(FIGHTER_STATES.IDLE);
    }

    // Auto-return from attack state
    if (this.isAttacking && this.attackCooldown <= 0) {
      this.isAttacking = false;
      this.attackBox.active = false;
      this.setState(FIGHTER_STATES.IDLE);
    }

    // Auto face opponent
    if (opponent && !this.isAttacking && !this.isHurt) {
      this.facing = opponent.position.x > this.position.x ? 1 : -1;
    }

    // Update state based on movement
    if (!this.isAttacking && !this.isHurt && !this.isBlocking) {
      if (this.isMoving) {
        this.setState(FIGHTER_STATES.RUNNING);
      } else if (!this.is_on_ground) {
        this.setState(FIGHTER_STATES.JUMPING);
      } else {
        this.setState(FIGHTER_STATES.IDLE);
      }
    }
  }

  updateHitbox() {
    // Center hitbox on fighter
    this.hitbox.x = this.position.x + (this.width - this.hitbox.width) / 2;
    this.hitbox.y = this.position.y;

    // Position attack box in front of fighter
    if (this.attackBox.active) {
      if (this.facing === 1) {
        this.attackBox.x = this.position.x + this.width - 20;
      } else {
        this.attackBox.x = this.position.x - this.attackBox.width + 20;
      }
      this.attackBox.y =
        this.position.y + this.height / 2 - this.attackBox.height / 2;
    }
  }

  updateAnimation(dt) {
    const stateToAnim = {
      [FIGHTER_STATES.IDLE]: "idle",
      [FIGHTER_STATES.RUNNING]: "run",
      [FIGHTER_STATES.ATTACKING]: "attack",
      [FIGHTER_STATES.HURT]: "hurt",
      [FIGHTER_STATES.BLOCKING]: "block",
    };

    const animName = stateToAnim[this.state] || "idle";
    const frameCount = this.animationFrames[animName] || 4;

    this.frameTime += dt;
    if (this.frameTime >= this.frameDuration) {
      this.frameTime = 0;
      this.currentFrame = (this.currentFrame + 1) % frameCount;
    }
  }

  attack() {
    if (
      this.isAttacking ||
      this.attackCooldown > 0 ||
      this.isHurt ||
      this.isBlocking
    )
      return;

    this.isAttacking = true;
    this.attackCooldown = 0.4;
    this.currentFrame = 0;
    this.setState(FIGHTER_STATES.ATTACKING);

    // Activate attack box
    setTimeout(() => {
      if (this.isAttacking) {
        this.attackBox.active = true;
        this.attackBox.damage = Math.floor(10 + this.strength / 10);

        setTimeout(() => {
          this.attackBox.active = false;
        }, 100);
      }
    }, 80);
  }

  block(active) {
    if (this.isAttacking || this.isHurt) return;

    this.isBlocking = active;
    this.blockHeld = active;
    if (active) {
      this.setState(FIGHTER_STATES.BLOCKING);
    } else if (this.state === FIGHTER_STATES.BLOCKING) {
      this.setState(FIGHTER_STATES.IDLE);
    }
  }

  takeDamage(amount, attacker) {
    if (this.hurtCooldown > 0 || this.health <= 0) return 0;

    let actualDamage = amount;

    if (this.isBlocking) {
      // Blocking reduces damage significantly
      actualDamage = Math.floor(amount * 0.2);
      this.velocity.x = attacker.facing * 3;
    } else {
      // Apply defense reduction
      actualDamage = Math.max(1, Math.floor(amount * (1 - this.defense / 200)));
      this.velocity.x = attacker.facing * 6;
      this.isHurt = true;
      this.hurtCooldown = 0.3;
      this.isAttacking = false;
      this.attackBox.active = false;
      this.currentFrame = 0;
      this.setState(FIGHTER_STATES.HURT);
    }

    this.health = Math.max(0, this.health - actualDamage);
    return actualDamage;
  }

  isAttackHitting(opponent) {
    if (!this.attackBox.active) return false;

    return (
      this.attackBox.x < opponent.hitbox.x + opponent.hitbox.width &&
      this.attackBox.x + this.attackBox.width > opponent.hitbox.x &&
      this.attackBox.y < opponent.hitbox.y + opponent.hitbox.height &&
      this.attackBox.y + this.attackBox.height > opponent.hitbox.y
    );
  }

  // Attach a DOM element to represent this fighter (for DOM/SVG rendering)
  attach(el) {
    this.el = el;
    if (!this.el) return;

    Object.assign(this.el.style, {
      position: "absolute",
      width: this.width + "px",
      height: this.height + "px",
      willChange: "transform",
      overflow: "visible",
    });

    // Create the fighter visual
    this.el.innerHTML = `
      <div class="fighter-body ${this.characterType}" style="
        width: 100%;
        height: 100%;
        position: relative;
      ">
        <div class="fighter-sprite"></div>
      </div>
    `;

    this.render();
  }

  // DOM-based render
  render(debugHitboxes = false) {
    if (!this.el) return;

    // Position and flip
    const scaleX = this.facing;
    this.el.style.transform = `translate(${Math.round(
      this.position.x
    )}px, ${Math.round(this.position.y)}px) scaleX(${scaleX})`;

    // Update animation class
    const body = this.el.querySelector(".fighter-body");
    if (body) {
      body.className = `fighter-body ${this.characterType} state-${this.state} frame-${this.currentFrame}`;

      // Add blocking visual feedback
      if (this.isBlocking) {
        body.classList.add("blocking");
      }
      if (this.isHurt) {
        body.classList.add("hurt");
      }
    }

    if (debugHitboxes) {
      this.renderHitboxes();
    }
  }

  // Debug: visualize hitboxes
  renderHitboxes() {
    // Remove old hitbox visualizations
    const oldHitboxes = this.el.querySelectorAll(".hitbox-debug");
    oldHitboxes.forEach((el) => el.remove());

    // Render main hitbox (green outline)
    const hitboxEl = document.createElement("div");
    hitboxEl.className = "hitbox-debug";
    Object.assign(hitboxEl.style, {
      position: "absolute",
      left: this.hitbox.x - this.position.x + "px",
      top: "0",
      width: this.hitbox.width + "px",
      height: this.hitbox.height + "px",
      border: "2px solid lime",
      pointerEvents: "none",
      boxSizing: "border-box",
      opacity: "0.5",
    });
    this.el.appendChild(hitboxEl);

    // Render attack box if active (red outline)
    if (this.attackBox.active) {
      const attackEl = document.createElement("div");
      attackEl.className = "hitbox-debug";
      Object.assign(attackEl.style, {
        position: "absolute",
        left: this.attackBox.x - this.position.x + "px",
        top: this.attackBox.y - this.position.y + "px",
        width: this.attackBox.width + "px",
        height: this.attackBox.height + "px",
        border: "2px solid red",
        backgroundColor: "rgba(255, 0, 0, 0.3)",
        pointerEvents: "none",
        boxSizing: "border-box",
      });
      this.el.appendChild(attackEl);
    }
  }

  reset(x) {
    this.health = 100;
    this.position.x = x || this.position.x;
    this.position.y = 300;
    this.velocity = { x: 0, y: 0 };
    this.isAttacking = false;
    this.isBlocking = false;
    this.isHurt = false;
    this.attackCooldown = 0;
    this.hurtCooldown = 0;
    this.setState(FIGHTER_STATES.IDLE);
  }

  // Clean up DOM element if created/attached
  destroy() {
    if (this.el && this.el.remove) this.el.remove();
    this.el = null;
  }

  // Convenience getters/setters so callers can use fighter.x / fighter.y
  get x() {
    return this.position.x;
  }
  set x(v) {
    this.position.x = v;
  }
  get y() {
    return this.position.y;
  }
  set y(v) {
    this.position.y = v;
  }
}
