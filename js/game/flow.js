/* NEON STARFALL | js/game/flow.js | Game flow: start, pause, resume, game over */

function isMobileExperience() {
  const coarsePointer = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const smallViewport = typeof window !== 'undefined' && window.innerWidth <= 768;
  const hasTouch = typeof window !== 'undefined' && ('ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));
  return Boolean(coarsePointer || (hasTouch && smallViewport) || smallViewport);
}

function syncMobileControlHints() {
  const mobile = isMobileExperience();
  if (gameShell && gameShell.classList) {
    gameShell.classList.toggle('is-mobile-ui', mobile);
    gameShell.classList.toggle('is-desktop-ui', !mobile);
  }
  if (novaPanel && hudLeftStack && hudBottom) {
    if (mobile) {
      if (novaPanel.parentNode !== hudBottom && typeof hudBottom.insertBefore === 'function') {
        hudBottom.insertBefore(novaPanel, btnNova || null);
      }
    } else if (novaPanel.parentNode !== hudLeftStack && typeof hudLeftStack.appendChild === 'function') {
      hudLeftStack.appendChild(novaPanel);
    }
  }
  if (novaBtnHint) {
    novaBtnHint.textContent = mobile ? '(더블 터치)' : '(Space / 클릭)';
  }
  if (ctrlNovaKey) {
    ctrlNovaKey.textContent = mobile ? '더블 터치 / 버튼' : 'Space / 클릭';
  }
}

function confirmMobileTutorialAndStart() {
  markMobileTutorialSeen();
  if (overlayMobileTutorial) {
    overlayMobileTutorial.classList.add('hidden');
  }
  startGame(true);
}

function blurActiveElement() {
  if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
}

function startGame(skipTutorial = false) {
  if (!validateAndSyncNickname()) {
    return;
  }

  blurActiveElement();

  const shouldSkipTutorial = skipTutorial === true;
  if (!shouldSkipTutorial && isMobileExperience() && !hasSeenMobileTutorial() && overlayMobileTutorial) {
    initAudio();
    sfxClick();
    closeRankingModal();
    if (visitInfoWrap) visitInfoWrap.classList.remove('open');
    overlayMobileTutorial.classList.remove('hidden');
    return;
  }

  initAudio();
  closeRankingModal();
  if (overlayMobileTutorial) overlayMobileTutorial.classList.add('hidden');
  if (visitInfoWrap) visitInfoWrap.classList.remove('open');
  if (typeof resetTouchTapState === 'function') resetTouchTapState();
  if (typeof showcaseState !== 'undefined') showcaseState.seeded = false;

  bestScore = loadBest(difficulty);
  score = 0;
  combo = 1;
  comboTimer = 0;
  wave = 1;
  xp = 0;
  xpToNext = getXpToNext(1);
  augmentStacks = {};
  currentAugmentChoices = [];
  levelupResumeTimer = 0;
  pendingAugmentToast = null;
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
  player.trailHead = 0;
  pointer.x = player.x;
  pointer.y = player.y;
  pointer.active = false;
  if (typeof clearPointerOffset === 'function') clearPointerOffset();

  const areaScale = getViewportHazardScale();
  const isHard = difficulty === 'hard';
  orbSpawnTimer = 0.3;
  hazardSpawnTimer = (isHard ? 0.96 : 1.08) / Math.sqrt(areaScale);
  laserSpawnTimer = (isHard ? 5.8 : 10.0) / Math.sqrt(areaScale);
  pendingCrossLaserTimer = 0;
  vortexSpawnTimer = (isHard ? 11.5 : 19.0) / Math.sqrt(areaScale);
  powerupSpawnTimer = 11;
  pauseFrameRendered = false;

  // Rebuild shield pips & reset HUD dirty cache
  rebuildShieldPips();
  if (typeof resetHudCache === 'function') resetHudCache();

  state = 'playing';
  overlayStart.classList.add('hidden');
  overlayLevelup.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayGameover.classList.add('hidden');
  rebuildOwnedAugmentsHUD();
  updateHUD();

  const launchCol = typeof getCurrentShip === 'function' ? getCurrentShip().accent : '#22d3ee';
  addShockwave(player.x, player.y, 140, launchCol, 4);
  spawnParticles(player.x, player.y, launchCol, 20, 60, 220, 2, 4);
  sfxStart();
  startBgm();
}

function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused';
  pauseFrameRendered = false;
  if (typeof resetTouchTapState === 'function') resetTouchTapState();
  if (typeof keys !== 'undefined') {
    keys.up = false;
    keys.down = false;
    keys.left = false;
    keys.right = false;
  }
  stopBgm();
  if (typeof syncPauseAudioUI === 'function') syncPauseAudioUI();
  overlayPause.classList.remove('hidden');
}

function resumeGame() {
  if (state !== 'paused') return;
  blurActiveElement();
  state = 'playing';
  pauseFrameRendered = false;
  lastTime = performance.now();
  const preserveAugInvuln = Boolean(typeof pointer !== 'undefined' && pointer.augmentInvuln);
  if (typeof resetTouchTapState === 'function') resetTouchTapState();
  if (typeof armPointerResumeOffset === 'function') armPointerResumeOffset(preserveAugInvuln);
  overlayPause.classList.add('hidden');
  if (typeof syncBgmPlayback === 'function') syncBgmPlayback();
}

function endGame() {
  state = 'gameover';
  if (typeof resetTouchTapState === 'function') resetTouchTapState();
  if (typeof clearPointerOffset === 'function') clearPointerOffset();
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

  if (typeof recordPlayLog === 'function') {
    recordPlayLog({
      mode: difficulty,
      nickname: playerNickname || '익명',
      score: finalScore,
      wave,
      durationSec: Math.max(0, Math.round(elapsed)),
      device: isMobileExperience() ? 'mobile' : 'desktop',
      screen: `${Math.round(width)}x${Math.round(height)}`,
      augments: typeof formatAugmentSummary === 'function' ? formatAugmentSummary(augmentStacks) : 'none'
    });
  }
}
