/* NEON STARFALL | js/game/flow.js | Game flow: start, pause, resume, game over */

function startGame() {
  if (!validateAndSyncNickname()) {
    return;
  }

  initAudio();
  closeRankingModal();
  if (visitInfoWrap) visitInfoWrap.classList.remove('open');

  bestScore = loadBest(difficulty);
  score = 0;
  combo = 1;
  comboTimer = 0;
  wave = 1;
  xp = 0;
  xpToNext = 90;
  augmentStacks = {};
  currentAugmentChoices = [];
  orbitAngle = 0;
  orbitalCooldowns = [0, 0];
  aegisCooldown = 0;
  elapsed = 0;
  novaCharge = 35;
  maxShields = difficulty === 'hard' ? 2 : 3;
  shields = maxShields;
  overdriveTimer = 0;
  shakeIntensity = 0;
  flashAlpha = 0;

  orbs = [];
  hazards = [];
  lasers = [];
  vortices = [];
  powerups = [];
  particles = [];
  shockwaves = [];
  floatTexts = [];

  player.x = width * 0.5;
  player.y = height * 0.72;
  player.vx = 0;
  player.vy = 0;
  player.tilt = 0;
  player.invuln = 1.2;
  player.trail = [];
  pointer.x = player.x;
  pointer.y = player.y;
  pointer.active = false;

  orbSpawnTimer = 0.3;
  hazardSpawnTimer = 0.75;
  laserSpawnTimer = difficulty === 'hard' ? 4.2 : 6.8;
  vortexSpawnTimer = difficulty === 'hard' ? 9.5 : 15.0;
  powerupSpawnTimer = 11;

  // Rebuild shield pips
  hudShields.innerHTML = '';
  for (let i = 0; i < maxShields; i++) {
    const pip = document.createElement('div');
    pip.className = 'shield-pip active';
    hudShields.appendChild(pip);
  }

  state = 'playing';
  overlayStart.classList.add('hidden');
  overlayLevelup.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayGameover.classList.add('hidden');
  rebuildOwnedAugmentsHUD();
  updateHUD();

  addShockwave(player.x, player.y, 140, '#22d3ee', 4);
  spawnParticles(player.x, player.y, '#22d3ee', 20, 60, 220, 2, 4);
  sfxStart();
  startBgm();
}

function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused';
  overlayPause.classList.remove('hidden');
}

function resumeGame() {
  if (state !== 'paused') return;
  state = 'playing';
  lastTime = performance.now();
  overlayPause.classList.add('hidden');
}

function endGame() {
  state = 'gameover';
  stopBgm();
  sfxGameOver();
  shakeIntensity = 18;
  flashColor = '#f43f5e';
  flashAlpha = 0.42;
  spawnParticles(player.x, player.y, '#22d3ee', 40, 80, 360, 2.5, 6);
  spawnParticles(player.x, player.y, '#f43f5e', 34, 60, 320, 2, 5);
  addShockwave(player.x, player.y, 240, '#f43f5e', 6);

  const finalScore = Math.floor(score);
  bestScore = loadBest(difficulty);
  let isNewBest = false;
  if (finalScore > bestScore) {
    bestScore = finalScore;
    saveBest(bestScore, difficulty);
    isNewBest = true;
  }

  resScore.textContent = finalScore.toLocaleString();
  resBest.textContent = bestScore.toLocaleString();
  resWave.textContent = String(wave);
  newBestTag.style.display = isNewBest ? 'inline-block' : 'none';
  overlayGameover.classList.remove('hidden');

  submitAndRenderGameOverRank(difficulty, playerNickname || '익명', finalScore, wave);
}
