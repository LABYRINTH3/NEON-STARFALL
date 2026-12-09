/* NEON STARFALL | js/core/state.js | Viewport and game-progress state */

// Game viewport state
let width = 0;
let height = 0;
let dpr = 1;
let animFrameId = null;
let lastTime = 0;

// Game State
let state = 'start'; // 'start' | 'playing' | 'paused' | 'levelup' | 'gameover'
let difficulty = 'normal'; // 'normal' | 'hard'
let selectedShipId = loadSelectedShip();
let playerNickname = loadNickname();
let score = 0;
let bestScore = loadBest(difficulty);
let combo = 1;
let comboTimer = 0;
let wave = 1; // Current Level (1, 2, 3...)
let xp = 0;
let xpToNext = 180;
let currentAugmentChoices = [];
let augmentStacks = {};
let orbitAngle = 0;
let orbitalCooldowns = [0, 0];
let aegisCooldown = 0;
let elapsed = 0;
