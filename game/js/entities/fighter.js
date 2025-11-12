// js/entities/fighter.js
export class Fighter {
    constructor(config) {
        this.name = config.name;
        this.position = { x: config.x ?? 0, y: config.y ?? 400 };
        this.velocity = { x: 0, y: 0 };
        this.width = 50;
        this.height = 100;
        this.color = config.color || "red";
        this.health = 100;

        // Optional DOM element for non-canvas rendering
        this.el = null;
    }



    update(dt, input, opponent) {
        // Example movement logic
        if (input?.isDown("ArrowLeft") || input?.isDown("a") || input?.isDown("A")) this.position.x -= 200 * dt;
        if (input?.isDown("ArrowRight") || input?.isDown("d") || input?.isDown("D")) this.position.x += 200 * dt;

        // Clamp within screen
        this.position.x = Math.max(0, Math.min(910, this.position.x));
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
                background: this.color,
                willChange: "transform",
            });
        }
        // Initial paint
        this.render();
    }

    // DOM-based render
    render() {
        if (!this.el) return; // No-op if not attached
        // Prefer transform for performance
        if (this.el instanceof HTMLElement) {
            this.el.style.transform = `translate(${Math.round(this.position.x)}px, ${Math.round(this.position.y)}px)`;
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
