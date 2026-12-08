/* NEON STARFALL | js/app/input.js | Pointer, touch and keyboard controls */

function isTypingInField(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

// Pointer & Touch Controls
function updatePointer(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = clientX - rect.left;
  pointer.y = clientY - rect.top;
  pointer.active = true;
}

canvas.addEventListener('pointermove', (e) => {
  if (state !== 'playing') return;
  updatePointer(e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'playing') return;
  initAudio();
  updatePointer(e.clientX, e.clientY);
  if (e.pointerType === 'mouse' && novaCharge >= 100) {
    triggerNova();
  }
});

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  const code = e.code;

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

  if (code === 'Space') {
    if (state === 'playing') {
      e.preventDefault();
      triggerNova();
    } else if (state === 'gameover') {
      e.preventDefault();
      startGame();
    }
  }
  if (state === 'levelup') {
    if (code === 'Digit1' || code === 'Numpad1') selectAugment(0);
    if (code === 'Digit2' || code === 'Numpad2') selectAugment(1);
    if (code === 'Digit3' || code === 'Numpad3') selectAugment(2);
    return;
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
