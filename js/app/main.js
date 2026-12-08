/* NEON STARFALL | js/app/main.js | Resize listener and startup on window load */

window.addEventListener('resize', () => {
  resizeCanvas();
  syncMobileControlHints();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') {
    pauseGame();
  }
});

window.onload = () => {
  resizeCanvas();
  syncMobileControlHints();
  updateHUD();
  initRankingAndVisitorUI();
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId);
  }
  lastTime = performance.now();
  animFrameId = requestAnimationFrame(loop);
};
