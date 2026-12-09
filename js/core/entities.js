/* NEON STARFALL | js/core/entities.js | Combat/effect state, input state, player, entity lists, spawn timers */

let novaCharge = 0; // 0 to 100
let maxShields = 3;
let shields = 3;
let overdriveTimer = 0;
let shakeIntensity = 0;
let flashAlpha = 0;
let flashColor = '#22d3ee';
let gridOffset = 0;

// Input state
const pointer = {
  x: 0,
  y: 0,
  prevX: 0,
  prevY: 0,
  active: false,
  offsetX: 0,
  offsetY: 0,
  initOffDist: 0,
  awaitingOffset: false,
  anchorSet: false,
  anchorX: 0,
  anchorY: 0,
  mergeElapsed: 0,
  pullSpeed: 0,
  augmentInvuln: false,
  augmentInvulnElapsed: 0,
  augmentIdleTimer: 0,
  velX: 0,
  velY: 0
};
const keys = { up: false, down: false, left: false, right: false };

function isPlayerInvulnerable() {
  return player.invuln > 0 || pointer.augmentInvuln;
}

// Entities
const player = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  radius: 15,
  angle: -Math.PI / 2,
  tilt: 0,
  invuln: 0,
  trail: []
};

let stars = [];
let nebulae = [];
let orbs = [];
let hazards = [];
let lasers = [];
let vortices = [];
let powerups = [];
let particles = [];
let shockwaves = [];
let floatTexts = [];

let orbSpawnTimer = 0;
let hazardSpawnTimer = 0;
let laserSpawnTimer = 0;
let vortexSpawnTimer = 0;
let powerupSpawnTimer = 0;
