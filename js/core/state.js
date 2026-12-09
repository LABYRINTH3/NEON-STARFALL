/* NEON STARFALL | js/core/state.js | Viewport and game-progress state */

// Game viewport state
let width = 0;
let height = 0;
let dpr = 1;
let canvasRectLeft = 0;
let canvasRectTop = 0;
let canvasRectReady = false;
let animFrameId = null;
let lastTime = 0;
let frameNowMs = 0;
let pauseFrameRendered = false;

// Game State
let state = 'start'; // 'start' | 'playing' | 'paused' | 'levelup' | 'levelup_closing' | 'gameover'
let difficulty = 'normal'; // 'normal' | 'hard'
let selectedShipId = loadSelectedShip();
let playerNickname = loadNickname();
let score = 0;
let bestScore = loadBest(difficulty);
let combo = 1;
let comboTimer = 0;
function getXpToNext(level) {
  const base = Math.floor(180 + 135 * Math.pow(Math.max(0, level - 1), 0.82));
  return level <= 4 ? Math.round(base * 1.1) : base;
}

let wave = 1; // Current Level (1, 2, 3...)
let xp = 0;
let xpToNext = getXpToNext(1);
let currentAugmentChoices = [];
let augmentStacks = {};
let levelupResumeTimer = 0;
let pendingAugmentToast = null;
let orbitAngle = 0;
let orbitalCooldowns = [0, 0];
let aegisCooldown = 0;
let elapsed = 0;
