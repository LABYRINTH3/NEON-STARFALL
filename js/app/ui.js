/* NEON STARFALL | js/app/ui.js | UI button listeners */

const shipDial = {
  pos: 0,
  target: 0,
  activeIdx: 0,
  dragging: false,
  dragStartX: 0,
  dragStartPos: 0,
  lastX: 0,
  lastTime: 0,
  velocity: 0,
  moved: false,
  rafId: null,
  pulseTimer: null,
  wheelAccum: 0,
  bound: false
};

function wrapShipIndex(n) {
  const count = typeof SHIPS !== 'undefined' && SHIPS.length ? SHIPS.length : 1;
  return ((Math.round(n) % count) + count) % count;
}

function getShipIndexById(shipId) {
  if (typeof SHIPS === 'undefined') return 0;
  for (let i = 0; i < SHIPS.length; i++) {
    if (SHIPS[i].id === shipId) return i;
  }
  return 0;
}

function shortestShipStep(fromFloat, toIdx) {
  const n = SHIPS.length;
  const curIdx = wrapShipIndex(fromFloat);
  let delta = ((toIdx - curIdx) % n + n) % n;
  if (delta > n / 2) delta -= n;
  return Math.round(fromFloat) + delta;
}

function triggerDialPulse() {
  const wrap = document.getElementById('ship-dial-wrap');
  if (!wrap || !wrap.classList) return;
  wrap.classList.remove('tick-pulse');
  void wrap.offsetWidth;
  wrap.classList.add('tick-pulse');
  if (shipDial.pulseTimer) clearTimeout(shipDial.pulseTimer);
  shipDial.pulseTimer = setTimeout(() => {
    wrap.classList.remove('tick-pulse');
    shipDial.pulseTimer = null;
  }, 150);
}

function renderShipDial() {
  if (typeof SHIPS === 'undefined' || !SHIPS.length) return;
  const n = SHIPS.length;
  const trackEl = document.getElementById('ship-picker-grid');
  const viewportEl = document.getElementById('ship-dial-viewport');
  const ticksEl = document.getElementById('ship-dial-ticks');
  const wrapEl = document.getElementById('ship-dial-wrap');
  const activeShip = SHIPS[shipDial.activeIdx] || SHIPS[0];

  if (wrapEl && wrapEl.style && typeof wrapEl.style.setProperty === 'function') {
    wrapEl.style.setProperty('--dial-accent', activeShip.accent);
  }

  const vpW = viewportEl && typeof viewportEl.getBoundingClientRect === 'function'
    ? viewportEl.getBoundingClientRect().width
    : 280;
  const isCompact = vpW > 0 && vpW < 255;
  const radiusX = isCompact ? 84 : 104;

  if (trackEl && trackEl.children) {
    for (let i = 0; i < trackEl.children.length; i++) {
      const btn = trackEl.children[i];
      let d = ((i - shipDial.pos) % n + n) % n;
      if (d > n / 2) d -= n;
      const absD = Math.abs(d);
      const angle = d * (Math.PI / 4.2);
      const x = Math.sin(angle) * radiusX;
      const scale = Math.max(0.46, 1.18 - absD * 0.34);
      const opacity = absD >= 2.35 ? 0 : Math.max(0, 1 - absD * 0.42);
      const rotY = Math.max(-62, Math.min(62, d * 28));
      const isCenter = i === shipDial.activeIdx;

      btn.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) perspective(320px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      btn.style.opacity = opacity.toFixed(3);
      btn.style.zIndex = String(Math.max(1, Math.round(12 - absD * 4)));
      btn.style.pointerEvents = absD < 2.05 ? 'auto' : 'none';
      btn.classList.toggle('active', isCenter);
      btn.setAttribute('aria-checked', isCenter ? 'true' : 'false');
    }
  }

  if (ticksEl && ticksEl.style) {
    const pxOffset = -shipDial.pos * 64;
    ticksEl.style.backgroundPosition = `calc(50% + ${pxOffset.toFixed(1)}px) bottom, calc(50% + ${pxOffset.toFixed(1)}px) bottom`;
  }
}

function commitShipSelection(idx, dir = 1, withEffect = false) {
  if (typeof SHIPS === 'undefined' || !SHIPS.length) return;
  const wrapped = wrapShipIndex(idx);
  const ship = SHIPS[wrapped] || SHIPS[0];
  shipDial.activeIdx = wrapped;
  selectedShipId = ship.id;
  saveSelectedShip(ship.id);

  const nameEl = document.getElementById('ship-picker-name');
  if (nameEl) {
    nameEl.textContent = ship.name;
    nameEl.style.color = ship.accent;
  }
  const indexEl = document.getElementById('ship-picker-index');
  if (indexEl) {
    const curStr = String(wrapped + 1).padStart(2, '0');
    const totStr = String(SHIPS.length).padStart(2, '0');
    indexEl.textContent = `${curStr} / ${totStr}`;
  }
  const viewportEl = document.getElementById('ship-dial-viewport');
  if (viewportEl) {
    viewportEl.setAttribute('aria-valuenow', String(wrapped + 1));
    viewportEl.setAttribute('aria-valuetext', ship.name);
  }

  if (withEffect) {
    initAudio();
    if (typeof sfxDialTick === 'function') sfxDialTick(dir);
    else sfxClick();
    triggerDialPulse();
    if (state === 'start') {
      addShockwave(player.x, player.y, 76, ship.accent, 3);
      spawnParticles(player.x, player.y, ship.accent, 14, 50, 180, 1.8, 3.6);
    }
  }
}

function stopShipDialAnim() {
  if (shipDial.rafId !== null) {
    cancelAnimationFrame(shipDial.rafId);
    shipDial.rafId = null;
  }
}

function animateShipDialTo(targetPos) {
  shipDial.target = targetPos;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || typeof requestAnimationFrame !== 'function') {
    stopShipDialAnim();
    shipDial.pos = targetPos;
    renderShipDial();
    return;
  }
  if (shipDial.rafId !== null) return;
  const step = () => {
    if (shipDial.dragging) {
      shipDial.rafId = null;
      return;
    }
    const diff = shipDial.target - shipDial.pos;
    if (Math.abs(diff) < 0.004) {
      shipDial.pos = shipDial.target;
      shipDial.rafId = null;
      renderShipDial();
      return;
    }
    shipDial.pos += diff * 0.24;
    renderShipDial();
    shipDial.rafId = requestAnimationFrame(step);
  };
  shipDial.rafId = requestAnimationFrame(step);
}

function stepShipDial(delta, withEffect = true) {
  if (typeof SHIPS === 'undefined' || !SHIPS.length || !delta) return;
  const nextTarget = Math.round(shipDial.target) + delta;
  const nextIdx = wrapShipIndex(nextTarget);
  commitShipSelection(nextIdx, delta >= 0 ? 1 : -1, withEffect);
  animateShipDialTo(nextTarget);
}

function selectShip(shipId, withEffect = false) {
  if (typeof getShipById !== 'function' || typeof SHIPS === 'undefined') return;
  const ship = getShipById(shipId);
  const idx = getShipIndexById(ship.id);
  const targetPos = withEffect ? shortestShipStep(shipDial.pos, idx) : idx;
  const dir = targetPos >= shipDial.pos ? 1 : -1;
  commitShipSelection(idx, dir, withEffect);
  if (withEffect) {
    animateShipDialTo(targetPos);
  } else {
    stopShipDialAnim();
    shipDial.pos = idx;
    shipDial.target = idx;
    renderShipDial();
  }
}

function bindShipDialControls() {
  if (shipDial.bound) return;
  const viewportEl = document.getElementById('ship-dial-viewport');
  const wrapEl = document.getElementById('ship-dial-wrap');
  const prevBtn = document.getElementById('btn-ship-prev');
  const nextBtn = document.getElementById('btn-ship-next');
  if (!viewportEl) return;
  shipDial.bound = true;

  if (prevBtn) {
    prevBtn.addEventListener('click', () => stepShipDial(-1, true));
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => stepShipDial(1, true));
  }

  viewportEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stopShipDialAnim();
    shipDial.dragging = true;
    shipDial.dragStartX = e.clientX;
    shipDial.dragStartPos = shipDial.pos;
    shipDial.lastX = e.clientX;
    shipDial.lastTime = performance.now();
    shipDial.velocity = 0;
    shipDial.moved = false;
  });

  viewportEl.addEventListener('pointermove', (e) => {
    if (!shipDial.dragging) return;
    const dx = e.clientX - shipDial.dragStartX;
    if (!shipDial.moved && Math.abs(dx) > 5) {
      shipDial.moved = true;
      if (wrapEl) wrapEl.classList.add('dragging');
      if (typeof viewportEl.setPointerCapture === 'function') {
        try { viewportEl.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      }
    }
    if (!shipDial.moved) return;

    const now = performance.now();
    const dtMs = Math.max(8, now - shipDial.lastTime);
    const stepPx = viewportEl.getBoundingClientRect().width < 255 ? 50 : 58;
    const stepDx = e.clientX - shipDial.lastX;
    shipDial.velocity = (-stepDx / stepPx) / (dtMs / 1000);
    shipDial.lastX = e.clientX;
    shipDial.lastTime = now;

    const prevRounded = Math.round(shipDial.pos);
    shipDial.pos = shipDial.dragStartPos - dx / stepPx;
    shipDial.target = shipDial.pos;
    const nextRounded = Math.round(shipDial.pos);
    if (nextRounded !== prevRounded) {
      const dir = nextRounded > prevRounded ? 1 : -1;
      commitShipSelection(wrapShipIndex(nextRounded), dir, true);
    }
    renderShipDial();
  });

  const finishDrag = (e) => {
    if (!shipDial.dragging) return;
    shipDial.dragging = false;
    if (wrapEl) wrapEl.classList.remove('dragging');
    if (e && typeof viewportEl.releasePointerCapture === 'function') {
      try { viewportEl.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    }
    if (!shipDial.moved) return;

    const idleMs = performance.now() - shipDial.lastTime;
    const rawMomentum = idleMs > 90 || Math.abs(shipDial.velocity) < 5 ? 0 : shipDial.velocity * 0.05;
    const momentum = Math.max(-1, Math.min(1, rawMomentum));
    const snapTarget = Math.round(shipDial.pos + momentum);
    const snapIdx = wrapShipIndex(snapTarget);
    if (snapIdx !== shipDial.activeIdx) {
      commitShipSelection(snapIdx, snapTarget >= shipDial.pos ? 1 : -1, true);
    }
    animateShipDialTo(snapTarget);
  };

  viewportEl.addEventListener('pointerup', finishDrag);
  viewportEl.addEventListener('pointercancel', finishDrag);

  viewportEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    shipDial.wheelAccum += raw;
    const threshold = 34;
    if (Math.abs(shipDial.wheelAccum) >= threshold) {
      const step = shipDial.wheelAccum > 0 ? 1 : -1;
      shipDial.wheelAccum = 0;
      stepShipDial(step, true);
    }
  }, { passive: false });

  viewportEl.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft') {
      e.preventDefault();
      stepShipDial(-1, true);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      stepShipDial(1, true);
    }
  });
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
    btn.addEventListener('click', () => {
      if (shipDial.moved) {
        shipDial.moved = false;
        return;
      }
      if (ship.id === selectedShipId) {
        // Clicking the already-centered ship advances the dial smoothly by 1
        stepShipDial(1, true);
      } else {
        selectShip(ship.id, true);
      }
    });
    gridEl.appendChild(btn);
  }
  bindShipDialControls();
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
  levelupResumeTimer = 0;
  pendingAugmentToast = null;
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

let pauseAudioUIBound = false;

function previewAudioChannel(channel) {
  initAudio();
  if (channel === 'bgm') {
    if (typeof playBgmVolumePreview === 'function') playBgmVolumePreview();
    return;
  }
  if (channel === 'sfx') {
    if (typeof sfxVolumePreview === 'function') sfxVolumePreview();
    return;
  }
  if (typeof isSfxAudible === 'function' && isSfxAudible()) {
    if (typeof sfxVolumePreview === 'function') sfxVolumePreview();
  } else if (typeof isBgmAudible === 'function' && isBgmAudible()) {
    if (typeof playBgmVolumePreview === 'function') playBgmVolumePreview();
  }
}

function syncPauseAudioUI() {
  if (typeof audioSettings === 'undefined') return;
  const rows = [
    { ch: 'master', row: audioRowMaster, muteBtn: btnMuteMaster, slider: volMasterInput, valEl: valMasterEl },
    { ch: 'bgm', row: audioRowBgm, muteBtn: btnMuteBgm, slider: volBgmInput, valEl: valBgmEl },
    { ch: 'sfx', row: audioRowSfx, muteBtn: btnMuteSfx, slider: volSfxInput, valEl: valSfxEl }
  ];

  for (let i = 0; i < rows.length; i++) {
    const item = rows[i];
    const pct = audioSettings[item.ch];
    const muted = Boolean(audioSettings[item.ch + 'Muted']) || pct <= 0;
    if (item.slider) {
      item.slider.value = String(pct);
      if (item.slider.style && typeof item.slider.style.setProperty === 'function') {
        item.slider.style.setProperty('--slider-pct', `${pct}%`);
      }
    }
    if (item.row && item.row.classList) {
      item.row.classList.toggle('is-muted', muted);
    }
    if (item.muteBtn) {
      item.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    }
    if (item.valEl) {
      item.valEl.textContent = (muted && pct > 0) ? 'OFF' : `${pct}%`;
    }
  }

  if (pauseAudioPanel && pauseAudioPanel.classList) {
    pauseAudioPanel.classList.toggle('master-muted', !isMasterAudible());
  }

  if (btnAudioReset) {
    const isDefault =
      audioSettings.master === 100 &&
      audioSettings.bgm === 100 &&
      audioSettings.sfx === 100 &&
      !audioSettings.masterMuted &&
      !audioSettings.bgmMuted &&
      !audioSettings.sfxMuted;
    if (btnAudioReset.classList) {
      btnAudioReset.classList.toggle('is-default', isDefault);
    }
    btnAudioReset.disabled = isDefault;
  }
}

function initPauseAudioUI() {
  if (pauseAudioUIBound) {
    syncPauseAudioUI();
    return;
  }
  pauseAudioUIBound = true;

  const channels = [
    { ch: 'master', slider: volMasterInput, muteBtn: btnMuteMaster },
    { ch: 'bgm', slider: volBgmInput, muteBtn: btnMuteBgm },
    { ch: 'sfx', slider: volSfxInput, muteBtn: btnMuteSfx }
  ];

  for (let i = 0; i < channels.length; i++) {
    const { ch, slider, muteBtn } = channels[i];
    if (slider) {
      slider.addEventListener('input', () => {
        initAudio();
        const nextVal = Number(slider.value);
        setChannelVolume(ch, nextVal, true);
        syncPauseAudioUI();
        if (nextVal > 0) {
          previewAudioChannel(ch);
        }
      });
      slider.addEventListener('change', () => {
        setChannelVolume(ch, Number(slider.value), true);
        syncPauseAudioUI();
      });
    }
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        if (typeof blurActiveElement === 'function') blurActiveElement();
        initAudio();
        const nowActive = toggleChannelMute(ch, true);
        syncPauseAudioUI();
        if (nowActive) {
          previewAudioChannel(ch);
        }
      });
    }
  }

  if (btnAudioReset) {
    btnAudioReset.addEventListener('click', () => {
      if (typeof blurActiveElement === 'function') blurActiveElement();
      initAudio();
      resetAudioSettings();
      syncPauseAudioUI();
      previewAudioChannel('master');
    });
  }

  syncPauseAudioUI();
}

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
