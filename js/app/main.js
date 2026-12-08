/* NEON STARFALL | js/app/main.js | Resize listener and startup on window load */

window.addEventListener('resize', resizeCanvas);

window.onload = () => {
  resizeCanvas();
  updateHUD();
  initRankingAndVisitorUI();
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId);
  }
  lastTime = performance.now();
  animFrameId = requestAnimationFrame(loop);
};
