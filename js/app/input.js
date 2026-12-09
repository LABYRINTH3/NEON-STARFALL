/* NEON STARFALL | js/app/input.js | Pointer, touch (with double-touch Nova), and keyboard controls */

let lastTouchTapTime = 0;
const DOUBLE_TAP_WINDOW_MS = 320;

function resetTouchTapState() {
  lastTouchTapTime = 0;
}

function isTypingInField(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

const POINTER_OFFSET_MIN_DIST = 24;
const POINTER_RESUME_DEADZONE = 4;

function clearPointerOffset() {
  pointer.offsetX = 0;
  pointer.offsetY = 0;
  pointer.initOffDist = 0;
  pointer.awaitingOffset = false;
  pointer.anchorSet = false;
  pointer.anchorX = 0;
  pointer.anchorY = 0;
  pointer.mergeElapsed = 0;
  pointer.pullSpeed = 0;
  pointer.augmentInvuln = false;
  pointer.augmentInvulnElapsed = 0;
  pointer.augmentIdleTimer = 0;
  pointer.velX = 0;
  pointer.velY = 0;
}

function armPointerResumeOffset(grantInvuln = false) {
  clearPointerOffset();
  pointer.active = false;
  pointer.awaitingOffset = true;
  pointer.augmentInvuln = Boolean(grantInvuln);
}

function latchPointerOffset(anchorX, anchorY, curX, curY) {
  const rawOffX = player.x - anchorX;
  const rawOffY = player.y - anchorY;
  const offDist = Math.hypot(rawOffX, rawOffY);
  if (offDist >= POINTER_OFFSET_MIN_DIST) {
    pointer.offsetX = rawOffX;
    pointer.offsetY = rawOffY;
    pointer.initOffDist = offDist;
    pointer.mergeElapsed = 0;
    pointer.pullSpeed = 0;
    pointer.augmentIdleTimer = 0;
  } else {
    pointer.offsetX = 0;
    pointer.offsetY = 0;
    pointer.initOffDist = 0;
    pointer.mergeElapsed = 0;
    pointer.pullSpeed = 0;
    // Cursor is already at the ship -> arrival complete, end augment invuln immediately
    pointer.augmentInvuln = false;
  }
  pointer.awaitingOffset = false;
  pointer.anchorSet = false;
  pointer.velX = 0;
  pointer.velY = 0;
  pointer.prevX = anchorX;
  pointer.prevY = anchorY;
  pointer.x = curX;
  pointer.y = curY;
  pointer.active = true;
}

// Pointer & Touch Controls
function updatePointer(clientX, clientY, immediateAnchor = false) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;

  if (pointer.awaitingOffset) {
    if (immediateAnchor) {
      latchPointerOffset(x, y, x, y);
      return;
    }
    if (!pointer.anchorSet) {
      pointer.anchorX = x;
      pointer.anchorY = y;
      pointer.anchorSet = true;
      pointer.x = x;
      pointer.y = y;
      pointer.prevX = x;
      pointer.prevY = y;
      return;
    }
    if (Math.hypot(x - pointer.anchorX, y - pointer.anchorY) < POINTER_RESUME_DEADZONE) {
      return;
    }
    latchPointerOffset(pointer.anchorX, pointer.anchorY, x, y);
    return;
  }

  if (!pointer.active) {
    pointer.prevX = x;
    pointer.prevY = y;
  }
  pointer.x = x;
  pointer.y = y;
  pointer.active = true;
}

canvas.addEventListener('pointermove', (e) => {
  if (state !== 'playing') return;
  if (e.pointerType === 'touch' && !e.isPrimary) return;
  updatePointer(e.clientX, e.clientY, false);
});

canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'playing') return;
  initAudio();

  if (e.pointerType === 'touch') {
    if (e.isPrimary) {
      updatePointer(e.clientX, e.clientY, true);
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

  updatePointer(e.clientX, e.clientY, true);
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

  if (code === 'ArrowUp' || code === 'KeyW') keys.up = true;
  if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;
  if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
  if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;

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
