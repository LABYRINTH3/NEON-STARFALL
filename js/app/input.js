/* NEON STARFALL | js/app/input.js | Pointer, touch, Apple Pencil (drag + double-tap Nova), and keyboard controls */

let lastTouchTapTime = 0;
const DOUBLE_TAP_WINDOW_MS = 320;

// Apple Pencil / stylus state (contact-only drag + tap-tap Nova with drag-vs-tap discrimination)
const PEN_DOUBLE_TAP_WINDOW_MS = 340;
const PEN_TAP_MAX_DURATION_MS = 280;
const PEN_TAP_MAX_MOVE = 28;
const PEN_DOUBLE_TAP_MAX_DIST = 68;

let activePenId = null;
let penDownOnCanvas = false;
let penDownTime = 0;
let penDownX = 0;
let penDownY = 0;
let penMovedTooFar = false;
let penDoubleTapConsumed = false;
let lastPenTapTime = 0;
let lastPenTapX = 0;
let lastPenTapY = 0;

function releaseActivePenCapture() {
  const penId = activePenId;
  activePenId = null;
  if (penId !== null && canvas && typeof canvas.releasePointerCapture === 'function') {
    try {
      canvas.releasePointerCapture(penId);
    } catch (_) {
      // Ignore if capture was already released
    }
  }
}

function resetPenInputState() {
  releaseActivePenCapture();
  penDownOnCanvas = false;
  penDownTime = 0;
  penDownX = 0;
  penDownY = 0;
  penMovedTooFar = false;
  penDoubleTapConsumed = false;
  lastPenTapTime = 0;
  lastPenTapX = 0;
  lastPenTapY = 0;
}

function resetTouchTapState() {
  lastTouchTapTime = 0;
  resetPenInputState();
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

  if (e.pointerType === 'pen') {
    if (e.isPrimary === false) return;
    const isKnownActive = activePenId !== null && (e.pointerId == null || e.pointerId === activePenId);
    const hasContactSignal =
      (typeof e.buttons === 'number' && (e.buttons & 1) !== 0) ||
      (typeof e.pressure === 'number' && e.pressure > 0);

    if (!isKnownActive) {
      // Ignore Apple Pencil hover; only adopt if tip is already pressed onto glass when gameplay resumes
      if (!hasContactSignal) return;
      activePenId = e.pointerId != null ? e.pointerId : 0;
      penDownOnCanvas = false;
      penMovedTooFar = true;
      penDoubleTapConsumed = false;
    } else if (penDownOnCanvas && !penMovedTooFar) {
      if (Math.hypot(e.clientX - penDownX, e.clientY - penDownY) > PEN_TAP_MAX_MOVE) {
        penMovedTooFar = true;
      }
    }

    updatePointer(e.clientX, e.clientY);
    return;
  }

  if (e.pointerType === 'touch' && !e.isPrimary) return;
  updatePointer(e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'playing') return;
  initAudio();

  if (e.pointerType === 'pen') {
    if (e.isPrimary === false) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    lastTouchTapTime = 0;

    const penId = e.pointerId != null ? e.pointerId : 0;
    if (activePenId !== null && activePenId !== penId) {
      releaseActivePenCapture();
    }
    activePenId = penId;
    if (typeof canvas.setPointerCapture === 'function' && e.pointerId != null) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {
        // Ignore capture errors on synthetic events
      }
    }

    const now = performance.now();
    const isDoubleTap =
      lastPenTapTime > 0 &&
      (now - lastPenTapTime) <= PEN_DOUBLE_TAP_WINDOW_MS &&
      Math.hypot(e.clientX - lastPenTapX, e.clientY - lastPenTapY) <= PEN_DOUBLE_TAP_MAX_DIST;

    penDownOnCanvas = true;
    penDownTime = now;
    penDownX = e.clientX;
    penDownY = e.clientY;
    penMovedTooFar = false;
    penDoubleTapConsumed = isDoubleTap;

    updatePointer(e.clientX, e.clientY);

    if (isDoubleTap) {
      lastPenTapTime = 0;
      if (novaCharge >= 100) {
        triggerNova();
      }
    }
    return;
  }

  if (activePenId !== null || lastPenTapTime > 0) {
    resetPenInputState();
  }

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

function finishPenContact(e, isCancel) {
  if (activePenId === null) return;
  if (e && e.pointerType && e.pointerType !== 'pen') return;
  if (e && e.pointerId != null && e.pointerId !== activePenId) return;

  if (!isCancel && penDownOnCanvas && state === 'playing') {
    const now = performance.now();
    const duration = now - penDownTime;
    const endMove =
      e && typeof e.clientX === 'number' && typeof e.clientY === 'number'
        ? Math.hypot(e.clientX - penDownX, e.clientY - penDownY)
        : 0;
    if (!penDoubleTapConsumed && !penMovedTooFar && endMove <= PEN_TAP_MAX_MOVE && duration <= PEN_TAP_MAX_DURATION_MS) {
      lastPenTapTime = now;
      lastPenTapX = penDownX;
      lastPenTapY = penDownY;
    } else {
      lastPenTapTime = 0;
    }
  } else if (isCancel) {
    lastPenTapTime = 0;
  }

  penDownOnCanvas = false;
  penMovedTooFar = false;
  penDoubleTapConsumed = false;
  releaseActivePenCapture();
}

window.addEventListener('pointerup', (e) => finishPenContact(e, false));
window.addEventListener('pointercancel', (e) => finishPenContact(e, true));
canvas.addEventListener('lostpointercapture', (e) => finishPenContact(e, true));
window.addEventListener('blur', resetTouchTapState);

// Prevent iPadOS Safari scroll, bounce, and selection callouts while dragging with Apple Pencil or touch
const preventCanvasTouchDefault = (e) => {
  if (state === 'playing' && typeof e.preventDefault === 'function') {
    e.preventDefault();
  }
};
canvas.addEventListener('touchstart', preventCanvasTouchDefault, { passive: false });
canvas.addEventListener('touchmove', preventCanvasTouchDefault, { passive: false });
canvas.addEventListener('contextmenu', preventCanvasTouchDefault);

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
