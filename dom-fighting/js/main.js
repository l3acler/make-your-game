
// Main game script

// Get DOM elements

// Game container
const game = document.getElementById("game");
if (!game) {
  console.error('Element with id="game" not found');
}
// Player element
const player = document.getElementById("player");
if (!player) {
  console.error('Element with id="player" not found');
}


// Input state
const keys = {
  ArrowLeft: false,
  ArrowRight: false,
  ArrowUp: false,
  ArrowDown: false,
  a : false,
  d : false,
  w : false,
  s : false,
  W : false,
  A : false,
  S : false,
  D : false,
};

// Player position
let x = 20, y = 20;
// Movement speed in pixels per second
const speed = 240;

// Input handling
window.addEventListener("keydown", (e) => {
    if(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "d", "w", "s", "W", "A", "S", "D"].includes(e.key)) e.preventDefault();
    if (e.key in keys) keys[e.key] = true;
});
window.addEventListener("keyup", (e) => {
    if (e.key in keys) keys[e.key] = false;
});


// Game loop
let last = performance.now();
function loop(now) {
    const dt = (now - last) / 1000;
    last = now;

    // Update player position based on input
    let dx = 0, dy = 0;
    if (keys.ArrowLeft || keys.a || keys.A) dx -= 1;
    if (keys.ArrowRight || keys.d || keys.D) dx += 1;
    if (keys.ArrowUp || keys.w || keys.W) dy -= 1;
    if (keys.ArrowDown || keys.s || keys.S) dy += 1;

    // Normalize diagonal movement
    if (dx !== 0 || dy !== 0) {
        const inv = 1/Math.sqrt(2);
        dx *= inv; dy*=inv;
    }
    // Update position
    x += dx * speed * dt;
    y += dy * speed * dt;
    

    // Constrain to game area
    const gw = game.clientWidth, gh = game.clientHeight;
    const pw = player.clientWidth, ph = player.clientHeight;
    x = Math.max(0, Math.min(gw - pw, x));
    y = Math.max(0, Math.min(gh - ph, y));

    // Apply position to player element
    player.style.left = x + "px";
    player.style.top = y + "px";
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);