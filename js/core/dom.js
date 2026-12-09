/* NEON STARFALL | js/core/dom.js | Canvas context and DOM element references */

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
const gameShell = document.getElementById('game-shell');

// DOM elements
const hudLeftStack = document.getElementById('hud-left-stack');
const hudBottom = document.getElementById('hud-bottom');
const hudScore = document.getElementById('hud-score');
const hudCombo = document.getElementById('hud-combo');
const hudWave = document.getElementById('hud-wave');
const hudXpBar = document.getElementById('hud-xp-bar');
const hudAugments = document.getElementById('hud-augments');
const hudShields = document.getElementById('hud-shields');
const novaPanel = document.getElementById('nova-panel');
const novaBar = document.getElementById('nova-bar');
const novaStatus = document.getElementById('nova-status');
const btnNova = document.getElementById('btn-nova');
const novaBtnHint = document.getElementById('nova-btn-hint');
const ctrlNovaKey = document.getElementById('ctrl-nova-key');
const btnMute = document.getElementById('btn-mute');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const btnPause = document.getElementById('btn-pause');

const overlayStart = document.getElementById('overlay-start');
const overlayLevelup = document.getElementById('overlay-levelup');
const lvupTitle = document.getElementById('lvup-title');
const augmentGrid = document.getElementById('augment-grid');
const overlayPause = document.getElementById('overlay-pause');
const overlayGameover = document.getElementById('overlay-gameover');
const overlayMobileTutorial = document.getElementById('overlay-mobile-tutorial');
const overlayRanking = document.getElementById('overlay-ranking');

const btnStart = document.getElementById('btn-start');
const btnTutorialOk = document.getElementById('btn-tutorial-ok');
const btnOpenRanking = document.getElementById('btn-open-ranking');
const btnResume = document.getElementById('btn-resume');
const btnPauseMenu = document.getElementById('btn-pause-menu');
const btnRestart = document.getElementById('btn-restart');
const btnGameoverRanking = document.getElementById('btn-gameover-ranking');
const btnToTitle = document.getElementById('btn-to-title');
const modeNormalBtn = document.getElementById('mode-normal');
const modeHardBtn = document.getElementById('mode-hard');

// Nickname elements
const nicknameField = document.getElementById('nickname-field');
const nicknameInput = document.getElementById('nickname-input');
const nicknameCount = document.getElementById('nickname-count');
const nicknameHint = document.getElementById('nickname-hint');

// Home visitor info badge elements
const visitInfoWrap = document.getElementById('visit-info-wrap');
const btnVisitInfo = document.getElementById('btn-visit-info');
const visitStatusDot = document.getElementById('visit-status-dot');
const visitTodayEl = document.getElementById('visit-today');
const visitTotalEl = document.getElementById('visit-total');
const visitNoteEl = document.getElementById('visit-note');

// Game Over result & rank elements
const resScore = document.getElementById('res-score');
const resBest = document.getElementById('res-best');
const resWave = document.getElementById('res-wave');
const newBestTag = document.getElementById('new-best-tag');
const gameoverRankBox = document.getElementById('gameover-rank-box');
const resRankMode = document.getElementById('res-rank-mode');
const resRankPill = document.getElementById('res-rank-pill');
const resRankMain = document.getElementById('res-rank-main');
const resRankSub = document.getElementById('res-rank-sub');

// Ranking modal elements
const btnCloseRanking = document.getElementById('btn-close-ranking');
const rankTabNormal = document.getElementById('rank-tab-normal');
const rankTabHard = document.getElementById('rank-tab-hard');
const rankingStatusDot = document.getElementById('ranking-status-dot');
const rankingStatusText = document.getElementById('ranking-status-text');
const btnRefreshRanking = document.getElementById('btn-refresh-ranking');
const rankingList = document.getElementById('ranking-list');
const rankingMySummary = document.getElementById('ranking-my-summary');
