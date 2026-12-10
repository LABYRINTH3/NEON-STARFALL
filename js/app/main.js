/* NEON STARFALL | js/app/main.js | Resize listener and startup on window load */

window.addEventListener('resize', () => {
  resizeCanvas();
  syncMobileControlHints();
  if (typeof renderShipDial === 'function') renderShipDial();
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (state === 'levelup_closing' && typeof finishLevelUpClose === 'function') {
    finishLevelUpClose();
  }
  if (state === 'playing') {
    pauseGame();
  }
});

window.onload = () => {
  resizeCanvas();
  syncMobileControlHints();
  if (typeof initShipPickerUI === 'function') initShipPickerUI();
  if (typeof initPauseAudioUI === 'function') initPauseAudioUI();
  if (typeof syncStartModeUI === 'function') syncStartModeUI();
  if (typeof seedStartShowcase === 'function') seedStartShowcase();
  updateHUD();
  initRankingAndVisitorUI();
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId);
  }
  lastTime = performance.now();
  animFrameId = requestAnimationFrame(loop);
};
