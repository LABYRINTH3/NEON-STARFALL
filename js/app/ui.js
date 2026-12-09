/* NEON STARFALL | js/app/ui.js | UI button listeners */

function selectShip(shipId, withEffect = false) {
  if (typeof getShipById !== 'function') return;
  const ship = getShipById(shipId);
  selectedShipId = ship.id;
  saveSelectedShip(ship.id);

  const nameEl = document.getElementById('ship-picker-name');
  if (nameEl) {
    nameEl.textContent = ship.name;
    nameEl.style.color = ship.accent;
  }

  const gridEl = document.getElementById('ship-picker-grid');
  if (gridEl && gridEl.children) {
    for (let i = 0; i < gridEl.children.length; i++) {
      const btn = gridEl.children[i];
      const active = btn.dataset && btn.dataset.shipId === ship.id;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    }
  }

  if (withEffect) {
    initAudio();
    sfxClick();
    if (state === 'start') {
      addShockwave(player.x, player.y, 76, ship.accent, 3);
      spawnParticles(player.x, player.y, ship.accent, 14, 50, 180, 1.8, 3.6);
    }
  }
}

function initShipPickerUI() {
  const gridEl = document.getElementById('ship-picker-grid');
  if (!gridEl || typeof SHIPS === 'undefined') return;

  gridEl.innerHTML = '';
  for (let i = 0; i < SHIPS.length; i++) {
    const ship = SHIPS[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ship-slot';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-label', ship.name);
    btn.title = ship.name;
    btn.dataset.shipId = ship.id;
    btn.style.setProperty('--ship-accent', ship.accent);
    btn.innerHTML = ship.svg;
    btn.addEventListener('click', () => selectShip(ship.id, true));
    gridEl.appendChild(btn);
  }
  selectShip(selectedShipId, false);
}

function syncStartModeUI() {
  const isHard = difficulty === 'hard';
  modeNormalBtn.classList.toggle('active', !isHard);
  modeHardBtn.classList.toggle('active', isHard);
  const consoleCard = document.getElementById('landing-console');
  if (consoleCard) {
    consoleCard.classList.toggle('is-hard', isHard);
  }
  const modePill = document.getElementById('console-mode-pill');
  if (modePill) {
    modePill.textContent = isHard ? 'HARDCORE · 2 SHIELDS' : 'NORMAL · 3 SHIELDS';
    modePill.classList.toggle('hard', isHard);
  }
}

function returnToMenu() {
  initAudio();
  sfxClick();
  stopBgm();
  closeRankingModal();
  if (overlayMobileTutorial) overlayMobileTutorial.classList.add('hidden');
  state = 'start';
  orbs = [];
  hazards = [];
  lasers = [];
  vortices = [];
  powerups = [];
  overlayGameover.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayLevelup.classList.add('hidden');
  overlayStart.classList.remove('hidden');
  syncStartModeUI();
  if (typeof seedStartShowcase === 'function') seedStartShowcase();
  refreshVisitStats(false);
}

// UI Button Listeners (state-guarded so hidden buttons can never accidentally trigger)
btnStart.addEventListener('click', () => {
  if (state === 'start') startGame();
});
btnRestart.addEventListener('click', () => {
  if (state === 'gameover') startGame();
});
btnPauseMenu.addEventListener('click', () => {
  if (state === 'paused') returnToMenu();
});
btnResume.addEventListener('click', () => {
  if (state === 'paused') resumeGame();
});

if (btnTutorialOk) {
  btnTutorialOk.addEventListener('click', confirmMobileTutorialAndStart);
}

btnToTitle.addEventListener('click', returnToMenu);

btnPause.addEventListener('click', () => {
  if (typeof blurActiveElement === 'function') blurActiveElement();
  if (state === 'playing') pauseGame();
  else if (state === 'paused') resumeGame();
});

btnNova.addEventListener('click', () => {
  if (typeof blurActiveElement === 'function') blurActiveElement();
  triggerNova();
});

btnMute.addEventListener('click', () => {
  if (typeof blurActiveElement === 'function') blurActiveElement();
  initAudio();
  isMuted = !isMuted;
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.85, audioCtx.currentTime, 0.03);
  }
  if (isMuted) {
    stopBgm();
  } else {
    sfxClick();
    if (state === 'playing') startBgm();
  }
  iconSoundOn.style.display = isMuted ? 'none' : 'block';
  iconSoundOff.style.display = isMuted ? 'block' : 'none';
});

modeNormalBtn.addEventListener('click', () => {
  initAudio();
  sfxClick();
  difficulty = 'normal';
  bestScore = loadBest(difficulty);
  syncStartModeUI();
});

modeHardBtn.addEventListener('click', () => {
  initAudio();
  sfxClick();
  difficulty = 'hard';
  bestScore = loadBest(difficulty);
  syncStartModeUI();
});

// Nickname Input Listeners
nicknameInput.addEventListener('input', () => {
  updateNicknameCounter();
  if (nicknameField.classList.contains('invalid')) {
    const check = validateNicknameRules(nicknameInput.value);
    if (check.ok) {
      clearNicknameError();
    } else {
      nicknameHint.textContent = check.message;
    }
  }
});

nicknameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    startGame();
  }
});

// Ranking Modal Listeners
btnOpenRanking.addEventListener('click', () => {
  initAudio();
  sfxClick();
  openRankingModal(difficulty);
});

btnGameoverRanking.addEventListener('click', () => {
  initAudio();
  sfxClick();
  openRankingModal(difficulty);
});

btnCloseRanking.addEventListener('click', () => {
  initAudio();
  sfxClick();
  closeRankingModal();
});

overlayRanking.addEventListener('click', (e) => {
  if (e.target === overlayRanking) {
    closeRankingModal();
  }
});

overlayRanking.addEventListener('wheel', (e) => {
  if (!isRankingModalOpen()) return;
  if (rankingList.contains(e.target)) return;
  if (rankingList.scrollHeight > rankingList.clientHeight) {
    e.preventDefault();
    rankingList.scrollTop += e.deltaY;
  }
}, { passive: false });

rankTabNormal.addEventListener('click', () => {
  initAudio();
  sfxClick();
  switchRankingTab('normal');
});

rankTabHard.addEventListener('click', () => {
  initAudio();
  sfxClick();
  switchRankingTab('hard');
});

btnRefreshRanking.addEventListener('click', () => {
  initAudio();
  sfxClick();
  refreshRankingView();
});

// Home Visitor Info Tooltip Listeners
visitInfoWrap.addEventListener('mouseenter', () => {
  refreshVisitStats(false);
});

btnVisitInfo.addEventListener('click', (e) => {
  e.stopPropagation();
  const opened = visitInfoWrap.classList.toggle('open');
  if (opened) {
    refreshVisitStats(false);
  }
});

document.addEventListener('click', (e) => {
  if (visitInfoWrap.classList.contains('open') && !visitInfoWrap.contains(e.target)) {
    visitInfoWrap.classList.remove('open');
  }
});
