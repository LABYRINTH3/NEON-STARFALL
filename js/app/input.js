/* NEON STARFALL | js/app/input.js | Pointer, touch (with double-touch Nova), and keyboard controls */

let lastTouchTapTime = 0;
const DOUBLE_TAP_WINDOW_MS = 320;

function resetTouchTapState() {
  lastTouchTapTime = 0;
}

function isTypingInField(target) {
  if (!target) return false;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || target.isContentEditable) return true;
  if (tag === 'INPUT') {
    const type = String(target.type || 'text').toLowerCase();
    return type !== 'range' && type !== 'checkbox' && type !== 'radio' && type !== 'button';
  }
  return false;
}

const POINTER_ARRIVAL_DIST = 20;
const SOFT_CATCHUP_DURATION = 0.72;

function clearPointerOffset() {
  pointer.softCatchupActive = false;
  pointer.softCatchupElapsed = 0;
  pointer.softCatchupDuration = SOFT_CATCHUP_DURATION;
  pointer.initCatchupDist = 0;
  pointer.augmentInvuln = false;
  pointer.augmentInvulnElapsed = 0;
  pointer.augmentIdleTimer = 0;
}

function armPointerResumeOffset(grantInvuln = false) {
  clearPointerOffset();
  pointer.active = false;
  pointer.softCatchupActive = true;
  pointer.softCatchupElapsed = 0;
  pointer.softCatchupDuration = SOFT_CATCHUP_DURATION;
  pointer.augmentInvuln = Boolean(grantInvuln);
}

// Pointer & Touch Controls (uses cached canvas rect to avoid forced layout reflow on every pointermove)
function updatePointer(clientX, clientY) {
  if (!canvasRectReady && typeof refreshCanvasRect === 'function') {
    refreshCanvasRect();
  }
  const x = clientX - canvasRectLeft;
  const y = clientY - canvasRectTop;
  const wasInactive = !pointer.active;

  pointer.x = x;
  pointer.y = y;
  pointer.active = true;

  if (wasInactive && (pointer.softCatchupActive || pointer.augmentInvuln)) {
    const pad = 22;
    const tx = Math.max(pad, Math.min(width - pad, x));
    const ty = Math.max(pad, Math.min(height - pad, y));
    const dist = Math.hypot(tx - player.x, ty - player.y);
    if (dist <= POINTER_ARRIVAL_DIST + 4) {
      // Cursor is already at the ship (e.g., 1/2/3 key pick) -> no catch-up or invuln needed
      pointer.softCatchupActive = false;
      pointer.augmentInvuln = false;
      pointer.initCatchupDist = 0;
    } else {
      pointer.initCatchupDist = dist;
      pointer.softCatchupElapsed = 0;
      pointer.augmentIdleTimer = 0;
    }
  }
}

canvas.addEventListener('pointermove', (e) => {
  if (state !== 'playing') return;
  if (e.pointerType === 'touch' && !e.isPrimary) return;
  updatePointer(e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'playing') return;
  initAudio();

  if (e.pointerType === 'touch') {
    if (e.isPrimary) {
      updatePointer(e.clientX, e.clientY);
    }
    const now = performance.now();
    if (now - lastTouchTapTime <= DOUBLE_TAP_WINDOW_MS) {
      lastTouchTapTime = 0;
      if (novaCharge >= 100) {
        triggerNova();
      }
    } else {
      lastTouchTapTime = now;
    }
    return;
  }

  updatePointer(e.clientX, e.clientY);
  if (e.pointerType === 'mouse' && novaCharge >= 100) {
    triggerNova();
  }
});

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  const code = e.code;

  if (overlayMobileTutorial && !overlayMobileTutorial.classList.contains('hidden')) {
    if (code === 'Enter' || code === 'Space') {
      e.preventDefault();
      confirmMobileTutorialAndStart();
    } else if (code === 'Escape') {
      e.preventDefault();
      overlayMobileTutorial.classList.add('hidden');
    }
    return;
  }

  if (isRankingModalOpen()) {
    if (code === 'Escape') {
      e.preventDefault();
      closeRankingModal();
    }
    return;
  }

  if (isTypingInField(e.target)) {
    return;
  }

  const isRangeFocus = Boolean(
    e.target && e.target.tagName === 'INPUT' && String(e.target.type || '').toLowerCase() === 'range'
  );
  if (state !== 'paused' && !isRangeFocus) {
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = true;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
  }

  if (state === 'levelup' || state === 'levelup_closing') {
    if (code === 'Space' || code === 'Enter') {
      e.preventDefault();
      return;
    }
    if (state === 'levelup') {
      if (code === 'Digit1' || code === 'Numpad1') selectAugment(0);
      if (code === 'Digit2' || code === 'Numpad2') selectAugment(1);
      if (code === 'Digit3' || code === 'Numpad3') selectAugment(2);
    }
    return;
  }
  if (code === 'Space') {
    if (state === 'playing') {
      e.preventDefault();
      triggerNova();
    } else if (state === 'gameover') {
      e.preventDefault();
      startGame();
    } else if (state === 'paused') {
      e.preventDefault();
    }
  }
  if (code === 'KeyP' || code === 'Escape') {
    if (state === 'playing') pauseGame();
    else if (state === 'paused') resumeGame();
  }
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (code === 'ArrowUp' || code === 'KeyW') keys.up = false;
  if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
  if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
  if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
});
