
// Simple game engine to handle update and render loops
// Usage: create an instance with update and render functions, then call start()
export class Engine {
    //! Initialize the engine with update and render functions
    constructor(updateFn, renderFn) {
        this.updateFn = updateFn;
        this.renderFn = renderFn;
        this.paused = false;
        this.lastTime = 0;
    }

    //! Start the game loop
    start() {
        // Initialize lastTime and begin loop
        this.lastTime = performance.now();
        requestAnimationFrame(this.loop.bind(this)); // Bind 'this' context
    }

    //! Main game loop
    loop(time) {
        // Skip update if paused
        if (this.paused) return;
        // Calculate delta time
        const dt = Math.min((time - this.lastTime) / 1000, 0.1);
        this.lastTime = time;

        // Update and render
        this.updateFn(dt);
        this.renderFn();

        // Request next frame
        requestAnimationFrame(this.loop.bind(this));
    }

    // Pause the engine
    pause() { this.paused = true; }
    // Resume the engine
    resume() {
        this.paused = false;
        this.lastTime = performance.now();
        this.start();
    }
}
