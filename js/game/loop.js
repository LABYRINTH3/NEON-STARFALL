/* NEON STARFALL | js/game/loop.js | Main loop with hidden-tab and pause idle skipping */

function loop(now) {
  animFrameId = requestAnimationFrame(loop);
  if (typeof document !== 'undefined' && document.hidden) {
    lastTime = now;
    return;
  }
  if (state === 'paused') {
    lastTime = now;
    if (pauseFrameRendered) return;
    frameNowMs = now;
    try {
      render();
      pauseFrameRendered = true;
    } catch (err) {
      console.error('NEON STARFALL pause render error:', err);
    }
    return;
  }

  frameNowMs = now;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  try {
    update(dt);
    render();
  } catch (err) {
    console.error('NEON STARFALL frame error:', err);
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
}
