/* NEON STARFALL | js/game/loop.js | Main loop */

function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  update(dt);
  render();
  animFrameId = requestAnimationFrame(loop);
}
