import { applyGravity } from "../core/physics.js";



const PLAYER_SPEED = 800; // pixels per second

export class Fighter {
    constructor(config) {
        this.name = config.name;
        this.position = { x: config.x ?? 0, y: config.y ?? 300 };
        this.velocity = { x: 0, y: 10 };
        this.width = 128;  // Display width (4x scale - doubled from 64)
        this.height = 256; // Display height (4x scale - doubled from 128)
        this.color = config.color || "red";
        this.health = 100;
        this.jump_strength = -10;
        this.is_on_ground = true;

        // Direction: 1 = facing right, -1 = facing left
        this.facing = 1;

        // Sprite sheet animation
        this.spriteSheet = config.spriteSheet || "../assets/placeholder-fighter.png";
        this.spriteWidth = config.spriteWidth || this.width;
        this.spriteHeight = config.spriteHeight || this.height;
        this.frameCount = config.frameCount || 1;
        this.currentFrame = 0;
        this.frameTime = 0;
        this.frameDuration = config.frameDuration || 0.1; // seconds per frame

        // Hitboxes for collision detection
        this.hitbox = {
            x: 0,
            y: 0,
            width: this.width,
            height: this.height
        };

        // Attack hitbox (when attacking)
        this.attackBox = {
            x: 0,
            y: 0,
            width: 120, // Doubled for bigger character
            height: 160, // Doubled for bigger character
            active: false
        };

        this.el = null;
    }

    update(dt, input, opponent) {
        // Shared physics for all fighters (no input handling here)
        applyGravity(this, dt);
        this.position.y += this.velocity.y;

        // Ground collision (adjusted for bigger character)
        const groundY = 300; // Moved up to center characters better
        if (this.position.y >= groundY) {
            this.position.y = groundY;
            this.velocity.y = 0;
            this.is_on_ground = true;
        }

        // Clamp within screen bounds (using game coordinate system: 960x540)
        this.position.x = Math.max(0, Math.min(960 - this.width, this.position.x));
        this.position.y = Math.max(0, Math.min(540 - this.height, this.position.y));

        // Update hitbox position
        this.updateHitbox();

        // Update sprite animation
        if (this.spriteSheet && this.frameCount > 1) {
            this.frameTime += dt;
            if (this.frameTime >= this.frameDuration) {
                this.frameTime = 0;
                this.currentFrame = (this.currentFrame + 1) % this.frameCount;
            }
        }
    }

    updateHitbox() {
        // Update main hitbox to match fighter position
        this.hitbox.x = this.position.x;
        this.hitbox.y = this.position.y;

        // Update attack box position (extends in front of fighter)
        if (this.attackBox.active) {
            // Position attack box in front of fighter
            // Assuming fighter faces right by default
            this.attackBox.x = this.position.x + this.width;
            this.attackBox.y = this.position.y + (this.height - this.attackBox.height) / 2;
        }
    }

    // Check collision with another fighter's hitbox
    isColliding(other) {
        return (
            this.hitbox.x < other.hitbox.x + other.hitbox.width &&
            this.hitbox.x + this.hitbox.width > other.hitbox.x &&
            this.hitbox.y < other.hitbox.y + other.hitbox.height &&
            this.hitbox.y + this.hitbox.height > other.hitbox.y
        );
    }

    // Check if attack box hits opponent
    isAttackHitting(opponent) {
        if (!this.attackBox.active) return false;

        return (
            this.attackBox.x < opponent.hitbox.x + opponent.hitbox.width &&
            this.attackBox.x + this.attackBox.width > opponent.hitbox.x &&
            this.attackBox.y < opponent.hitbox.y + opponent.hitbox.height &&
            this.attackBox.y + this.attackBox.height > opponent.hitbox.y
        );
    }

    // Activate attack hitbox (call when attacking)
    attack() {
        this.attackBox.active = true;
        // Deactivate after a short duration (attack animation time)
        setTimeout(() => {
            this.attackBox.active = false;
        }, 200); // 200ms attack duration
    }

    // Attach a DOM element to represent this fighter (for DOM/SVG rendering)
    attach(el) {
        this.el = el;
        if (!this.el) return;
        // Apply base styles if it's an HTML element
        if (this.el instanceof HTMLElement) {
            Object.assign(this.el.style, {
                position: "absolute",
                width: this.width + "px",
                height: this.height + "px",
                willChange: "transform",
                overflow: "hidden"
            });

            // If sprite sheet is provided, use it
            if (this.spriteSheet) {
                this.el.style.backgroundImage = `url(${this.spriteSheet})`;
                this.el.style.backgroundRepeat = "no-repeat";
                this.el.style.imageRendering = "pixelated"; // Keep pixels sharp
            } else {
                // Fallback to solid color
                this.el.style.background = this.color;
            }
        }
        // Initial paint
        this.render();
    }

    // DOM-based render
    render(debugHitboxes = false) {
        if (!this.el) return; // No-op if not attached
        // Prefer transform for performance
        if (this.el instanceof HTMLElement) {
            // Flip horizontally based on facing direction
            const scaleX = this.facing;
            this.el.style.transform = `translate(${Math.round(this.position.x)}px, ${Math.round(this.position.y)}px) scaleX(${scaleX})`;

            // Update sprite sheet frame position with 4x scaling (doubled from 2x)
            if (this.spriteSheet && this.frameCount > 1) {
                const scale = 4; // Scale factor to make sprite bigger (128x256 from 32x64)
                const frameX = -this.currentFrame * this.spriteWidth * scale;
                this.el.style.backgroundPosition = `${frameX}px 0px`;
                this.el.style.backgroundSize = `${this.spriteWidth * this.frameCount * scale}px ${this.spriteHeight * scale}px`;
            }

            // Optional: render hitboxes for debugging
            if (debugHitboxes) {
                this.renderHitboxes();
            }
        } else if (this.el && typeof this.el.setAttribute === "function") {
            // SVG element support (e.g., <rect>)
            this.el.setAttribute("x", String(this.position.x));
            this.el.setAttribute("y", String(this.position.y));
            this.el.setAttribute("width", String(this.width));
            this.el.setAttribute("height", String(this.height));
            if (this.el.tagName && this.el.tagName.toLowerCase() === "rect") {
                this.el.setAttribute("fill", this.color);
            }
        }
    }

    // Debug: visualize hitboxes
    renderHitboxes() {
        // Remove old hitbox visualizations
        const oldHitboxes = this.el.querySelectorAll('.hitbox-debug');
        oldHitboxes.forEach(el => el.remove());

        // Render main hitbox (green outline)
        const hitboxEl = document.createElement('div');
        hitboxEl.className = 'hitbox-debug';
        Object.assign(hitboxEl.style, {
            position: 'absolute',
            left: '0',
            top: '0',
            width: this.hitbox.width + 'px',
            height: this.hitbox.height + 'px',
            border: '2px solid lime',
            pointerEvents: 'none',
            boxSizing: 'border-box'
        });
        this.el.appendChild(hitboxEl);

        // Render attack box if active (red outline)
        if (this.attackBox.active) {
            const attackEl = document.createElement('div');
            attackEl.className = 'hitbox-debug';
            Object.assign(attackEl.style, {
                position: 'absolute',
                left: (this.attackBox.x - this.position.x) + 'px',
                top: (this.attackBox.y - this.position.y) + 'px',
                width: this.attackBox.width + 'px',
                height: this.attackBox.height + 'px',
                border: '2px solid red',
                backgroundColor: 'rgba(255, 0, 0, 0.2)',
                pointerEvents: 'none',
                boxSizing: 'border-box'
            });
            this.el.appendChild(attackEl);
        }
    }

    // Clean up DOM element if created/attached
    destroy() {
        if (this.el && this.el.remove) this.el.remove();
        this.el = null;
    }

    // Convenience getters/setters so callers can use fighter.x / fighter.y
    get x() { return this.position.x; }
    set x(v) { this.position.x = v; }
    get y() { return this.position.y; }
    set y(v) { this.position.y = v; }
}
