// js/entities/sprite-fighter.js
import { applyGravity } from "../core/physics.js";

// Fighter states
export const SPRITE_FIGHTER_STATES = {
  IDLE: "idle",
  RUNNING: "running",
  ATTACKING: "attacking",
  HURT: "hurt",
  BLOCKING: "blocking",
  DEAD: "dead",
};

export class SpriteFighter {
  constructor(config) {
    this.name = config.name || "Fighter";
    this.position = { x: config.x ?? 100, y: config.y ?? 300 };
    this.velocity = { x: 0, y: 0 };

    // Get sprite config from config or use defaults
    const spriteConfig = config.spriteConfig || {};
    const basePath = spriteConfig.basePath || "assets/Sprites/";
    const animConfig = spriteConfig.animations || {};

    // Sprite dimensions (configurable per character)
    this.spriteWidth = spriteConfig.spriteWidth || 96;
    this.spriteHeight = spriteConfig.spriteHeight || 96;

    // Display scale (how big to render on screen)
    this.scale = config.scale || 2.5;
    this.width = this.spriteWidth * this.scale;
    this.height = this.spriteHeight * this.scale;

    // Core properties
    this.health = 100;
    this.maxHealth = 100;
    this.facing = config.facing || 1; // 1 = right, -1 = left
    this.is_on_ground = true;
    this.jump_strength = -10;

    // Stats
    this.strength = config.strength || 75;
    this.speed = config.speed || 80;
    this.defense = config.defense || 65;

    // State machine
    this.state = SPRITE_FIGHTER_STATES.IDLE;
    this.isMoving = false;
    this.isAttacking = false;
    this.isBlocking = false;
    this.isHurt = false;
    this.attackCooldown = 0;
    this.hurtCooldown = 0;

    // Animation system - use custom config or defaults
    this.animations = {
      idle: {
        src: basePath + (animConfig.idle?.src || "IDLE.png"),
        frames: animConfig.idle?.frames || 10,
        frameDuration: animConfig.idle?.frameDuration || 0.1,
        loop: true,
      },
      running: {
        src: basePath + (animConfig.running?.src || "RUN.png"),
        frames: animConfig.running?.frames || 16,
        frameDuration: animConfig.running?.frameDuration || 0.05,
        loop: true,
      },
      attacking: {
        src: basePath + (animConfig.attacking?.src || "ATTACK 1.png"),
        frames: animConfig.attacking?.frames || 7,
        frameDuration: animConfig.attacking?.frameDuration || 0.06,
        loop: false,
      },
      hurt: {
        src: basePath + (animConfig.hurt?.src || "HURT.png"),
        frames: animConfig.hurt?.frames || 4,
        frameDuration: animConfig.hurt?.frameDuration || 0.1,
        loop: false,
      },
      blocking: {
        src: basePath + (animConfig.blocking?.src || "IDLE.png"),
        frames: animConfig.blocking?.frames || 1,
        frameDuration: animConfig.blocking?.frameDuration || 0.1,
        loop: true,
      },
    };

    this.currentFrame = 0;
    this.frameTime = 0;
    this.animationComplete = false;

    // Hitboxes
    this.hitbox = {
      x: 0,
      y: 0,
      width: this.width * 0.4,
      height: this.height * 0.9,
    };

    this.attackBox = {
      x: 0,
      y: 0,
      width: 100,
      height: 80,
      active: false,
      damage: 12,
    };

    // DOM element
    this.el = null;
    this.spriteEl = null;

    // Preload images
    this.loadedImages = {};
    this.preloadImages();
  }

  preloadImages() {
    Object.keys(this.animations).forEach((animName) => {
      const anim = this.animations[animName];
      const img = new Image();
      img.src = anim.src;
      this.loadedImages[animName] = img;
    });
  }

  setState(newState) {
    if (this.state !== newState) {
      this.state = newState;
      this.currentFrame = 0;
      this.frameTime = 0;
      this.animationComplete = false;
    }
  }

  update(dt, input, opponent) {
    // Update timers
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.hurtCooldown > 0) this.hurtCooldown -= dt;

    // Apply gravity
    applyGravity(this, dt);

    // Apply vertical velocity (gravity/jumping)
    this.position.y += this.velocity.y;

    // Ground collision
    const groundY = 280;
    if (this.position.y >= groundY) {
      this.position.y = groundY;
      this.velocity.y = 0;
      this.is_on_ground = true;
    }

    // Screen bounds
    this.position.x = Math.max(0, Math.min(960 - this.width, this.position.x));

    // Update hitboxes
    this.updateHitbox();

    // Update animation
    this.updateAnimation(dt);

    // Handle state transitions
    if (this.isHurt && this.hurtCooldown <= 0) {
      this.isHurt = false;
      this.setState(SPRITE_FIGHTER_STATES.IDLE);
    }

    if (this.isAttacking && this.animationComplete) {
      this.isAttacking = false;
      this.attackBox.active = false;
      this.setState(SPRITE_FIGHTER_STATES.IDLE);
    }

    // Auto face opponent
    if (opponent && !this.isAttacking && !this.isHurt) {
      this.facing = opponent.position.x > this.position.x ? 1 : -1;
    }

    // Update state based on movement
    if (!this.isAttacking && !this.isHurt && !this.isBlocking) {
      if (this.isMoving) {
        this.setState(SPRITE_FIGHTER_STATES.RUNNING);
      } else if (!this.is_on_ground) {
        this.setState(SPRITE_FIGHTER_STATES.IDLE);
      } else {
        this.setState(SPRITE_FIGHTER_STATES.IDLE);
      }
    }
  }

  updateHitbox() {
    // Center hitbox on fighter
    this.hitbox.x = this.position.x + (this.width - this.hitbox.width) / 2;
    this.hitbox.y = this.position.y + this.height * 0.1;

    // Position attack box in front of fighter
    if (this.attackBox.active) {
      if (this.facing === 1) {
        this.attackBox.x = this.position.x + this.width * 0.6;
      } else {
        this.attackBox.x =
          this.position.x - this.attackBox.width + this.width * 0.4;
      }
      this.attackBox.y = this.position.y + this.height * 0.3;
    }
  }

  updateAnimation(dt) {
    const anim = this.animations[this.state];
    if (!anim) return;

    this.frameTime += dt;

    if (this.frameTime >= anim.frameDuration) {
      this.frameTime = 0;

      if (this.currentFrame < anim.frames - 1) {
        this.currentFrame++;

        // Activate attack hitbox at the right frame (middle of animation)
        if (
          this.state === SPRITE_FIGHTER_STATES.ATTACKING &&
          this.currentFrame === Math.floor(anim.frames / 2)
        ) {
          this.attackBox.active = true;
          setTimeout(() => {
            this.attackBox.active = false;
          }, 100);
        }
      } else {
        if (anim.loop) {
          this.currentFrame = 0;
        } else {
          this.animationComplete = true;
        }
      }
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
    this.attackCooldown = 0.5;
    this.currentFrame = 0;
    this.animationComplete = false;
    this.attackBox.damage = Math.floor(12 + this.strength / 8);
    this.setState(SPRITE_FIGHTER_STATES.ATTACKING);
  }

  block(active) {
    if (this.isAttacking || this.isHurt) return;

    this.isBlocking = active;
    if (active) {
      this.setState(SPRITE_FIGHTER_STATES.BLOCKING);
    } else if (this.state === SPRITE_FIGHTER_STATES.BLOCKING) {
      this.setState(SPRITE_FIGHTER_STATES.IDLE);
    }
  }

  takeDamage(amount, attacker) {
    if (this.hurtCooldown > 0 || this.health <= 0) return 0;

    let actualDamage = amount;

    if (this.isBlocking) {
      actualDamage = Math.floor(amount * 0.15);
      this.velocity.x = attacker.facing * 4;
    } else {
      actualDamage = Math.max(1, Math.floor(amount * (1 - this.defense / 200)));
      this.velocity.x = attacker.facing * 8;
      this.isHurt = true;
      this.hurtCooldown = 0.4;
      this.isAttacking = false;
      this.attackBox.active = false;
      this.currentFrame = 0;
      this.animationComplete = false;
      this.setState(SPRITE_FIGHTER_STATES.HURT);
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

    // Create sprite element
    this.spriteEl = document.createElement("div");
    Object.assign(this.spriteEl.style, {
      position: "absolute",
      width: "100%",
      height: "100%",
      backgroundRepeat: "no-repeat",
      imageRendering: "pixelated",
    });
    this.el.appendChild(this.spriteEl);

    this.render();
  }

  render(debugHitboxes = false) {
    if (!this.el || !this.spriteEl) return;

    // Position and flip
    const scaleX = this.facing;
    this.el.style.transform = `translate(${Math.round(
      this.position.x
    )}px, ${Math.round(this.position.y)}px) scaleX(${scaleX})`;

    // Update sprite
    const anim = this.animations[this.state];
    if (anim) {
      const frameX = this.currentFrame * this.spriteWidth;
      this.spriteEl.style.backgroundImage = `url('${anim.src}')`;
      this.spriteEl.style.backgroundPosition = `-${frameX * this.scale}px 0`;
      this.spriteEl.style.backgroundSize = `${
        anim.frames * this.spriteWidth * this.scale
      }px ${this.height}px`;
    }

    // Block effect
    if (this.isBlocking) {
      this.spriteEl.style.filter = "brightness(0.7) saturate(0.5)";
    } else if (this.isHurt) {
      this.spriteEl.style.filter = "brightness(2) saturate(0.3)";
    } else {
      this.spriteEl.style.filter = "none";
    }

    if (debugHitboxes) {
      this.renderHitboxes();
    }
  }

  renderHitboxes() {
    // Remove old debug elements
    const oldDebug = this.el.querySelectorAll(".hitbox-debug");
    oldDebug.forEach((el) => el.remove());

    // Main hitbox
    const hitboxEl = document.createElement("div");
    hitboxEl.className = "hitbox-debug";
    Object.assign(hitboxEl.style, {
      position: "absolute",
      left: this.hitbox.x - this.position.x + "px",
      top: this.hitbox.y - this.position.y + "px",
      width: this.hitbox.width + "px",
      height: this.hitbox.height + "px",
      border: "2px solid lime",
      pointerEvents: "none",
      boxSizing: "border-box",
      opacity: "0.5",
    });
    this.el.appendChild(hitboxEl);

    // Attack hitbox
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
    this.health = this.maxHealth;
    this.position.x = x || this.position.x;
    this.position.y = 280;
    this.velocity = { x: 0, y: 0 };
    this.isAttacking = false;
    this.isBlocking = false;
    this.isHurt = false;
    this.attackCooldown = 0;
    this.hurtCooldown = 0;
    this.currentFrame = 0;
    this.animationComplete = false;
    this.setState(SPRITE_FIGHTER_STATES.IDLE);
  }

  destroy() {
    if (this.el && this.el.remove) this.el.remove();
    this.el = null;
  }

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
