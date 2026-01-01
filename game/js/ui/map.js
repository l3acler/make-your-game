// Map configuration
const TILE_SIZE = 32; // Original tile size in pixels
const TILESET_COLUMNS = 80; // Columns in map.png tileset
const TILESET_IMAGE = "assets/map.png"; // Tileset image path

// Player configuration
const PLAYER_SPEED = 6;
const GROUND_Y_TILE = 19; // Player walks on row 16 (0-indexed)

let playerX = 100;
let playerY = 0;
let cameraX = 0;
let mapData = null;
let mapWidthPx = 0;
let mapHeightPx = 0;

// Key states
const keys = { left: false, right: false };

// Fetch and parse the map CSV
fetch("map.csv")
  .then((res) => res.text())
  .then((text) => {
    const rows = text.trim().split("\n");
    mapData = rows.map((row) => row.split(",").map((n) => parseInt(n.trim())));

    drawMap(mapData);

    // Set player Y position based on ground level (after drawMap sets actualTileSize)
    const tileSize = window.actualTileSize || TILE_SIZE;
    playerY = GROUND_Y_TILE * tileSize - 80; // 80 = player height

    setupControls();
    gameLoop();

    // Handle window resize
    window.addEventListener("resize", () => {
      drawMap(mapData);
      playerY = GROUND_Y_TILE * (window.actualTileSize || TILE_SIZE) - 80;
    });
  })
  .catch((err) => console.error("Error loading map:", err));

/**
 * Draw the map using tile IDs from the CSV
 */
function drawMap(map) {
  const mapContainer = document.getElementById("map");
  const viewport = document.getElementById("viewport");
  if (!mapContainer || !viewport) return;

  mapContainer.innerHTML = "";

  const mapWidth = map[0].length;
  const mapHeight = map.length;

  // Calculate tile size to fill viewport height
  const viewportHeight = window.innerHeight;
  const scaledTileSize = Math.ceil(viewportHeight / mapHeight);

  // Use scaled tile size or original, whichever makes map fill viewport better
  const actualTileSize = Math.max(TILE_SIZE, scaledTileSize);

  // Set CSS custom properties for tile size
  document.documentElement.style.setProperty(
    "--tile-size",
    `${actualTileSize}px`
  );

  mapContainer.style.width = `${mapWidth * actualTileSize}px`;
  mapContainer.style.height = `${mapHeight * actualTileSize}px`;
  mapContainer.style.setProperty("--map-columns", mapWidth);

  // Update global values for camera/player calculations
  mapWidthPx = mapWidth * actualTileSize;
  mapHeightPx = mapHeight * actualTileSize;

  map.forEach((row, y) => {
    row.forEach((tileId, x) => {
      const tile = document.createElement("div");
      tile.className = "tile";

      // Handle negative tile IDs (flipped tiles in Tiled)
      const actualTileId = tileId < 0 ? Math.abs(tileId) & 0x1fffffff : tileId;

      // Calculate tile position in tileset (tile IDs are 1-based)
      const tileIndex = actualTileId - 1;
      // Use base TILE_SIZE (32) for tileset position since that's the tileset's actual pixel size
      const tileX = (tileIndex % TILESET_COLUMNS) * TILE_SIZE;
      const tileY = Math.floor(tileIndex / TILESET_COLUMNS) * TILE_SIZE;

      tile.style.backgroundImage = `url(${TILESET_IMAGE})`;
      tile.style.backgroundPosition = `-${
        tileX * (actualTileSize / TILE_SIZE)
      }px -${tileY * (actualTileSize / TILE_SIZE)}px`;

      mapContainer.appendChild(tile);
    });
  });

  // Store actual tile size for other calculations
  window.actualTileSize = actualTileSize;

  console.log(
    `Map loaded: ${mapWidth}x${mapHeight} tiles, tile size: ${actualTileSize}px`
  );
}

/**
 * Setup keyboard controls
 */
function setupControls() {
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
      keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
      keys.right = true;
  });

  document.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
      keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
      keys.right = false;
  });
}

/**
 * Update player and camera
 */
function update() {
  const viewport = document.getElementById("viewport");
  const viewportWidth = viewport.offsetWidth;
  const viewportHeight = viewport.offsetHeight;
  const playerWidth = 48;
  const playerHeight = 80;

  // Move player
  if (keys.left) playerX -= PLAYER_SPEED;
  if (keys.right) playerX += PLAYER_SPEED;

  // Clamp player to map bounds
  playerX = Math.max(0, Math.min(playerX, mapWidthPx - playerWidth));

  // Camera follows player (player stays near center)
  const targetCameraX = playerX - viewportWidth / 2 + playerWidth / 2;
  cameraX = Math.max(0, Math.min(targetCameraX, mapWidthPx - viewportWidth));

  // Calculate camera Y to keep player visible vertically
  const targetCameraY = playerY - viewportHeight / 2 + playerHeight / 2;
  const cameraY = Math.max(
    0,
    Math.min(targetCameraY, mapHeightPx - viewportHeight)
  );

  // Apply transforms
  const mapElement = document.getElementById("map");
  const playerElement = document.getElementById("player");

  mapElement.style.transform = `translate(${-cameraX}px, ${-cameraY}px)`;
  playerElement.style.left = `${playerX - cameraX}px`;
  playerElement.style.top = `${playerY - cameraY}px`;
}

/**
 * Game loop
 */
function gameLoop() {
  update();
  requestAnimationFrame(gameLoop);
}
