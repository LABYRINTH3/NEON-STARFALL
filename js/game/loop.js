/* NEON STARFALL | js/game/loop.js | Main loop */

function loop(now) {
  animFrameId = requestAnimationFrame(loop);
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
