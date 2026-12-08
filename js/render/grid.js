/* NEON STARFALL | js/render/grid.js | Perspective synth grid (batched strokes) */

function drawSynthGrid() {
  const horizonY = height * 0.62;
  const spanY = height - horizonY;
  ctx.save();
  ctx.strokeStyle = overdriveTimer > 0 ? 'rgba(251, 191, 36, 0.13)' : 'rgba(56, 189, 248, 0.10)';
  ctx.lineWidth = 1;

  // Batch all 25 perspective vertical lines into ONE single stroke call
  const centerX = width * 0.5;
  const topStep = width / 16;
  const bottomStep = width / 5.5;
  ctx.beginPath();
  for (let i = -12; i <= 12; i++) {
    ctx.moveTo(centerX + i * topStep, horizonY);
    ctx.lineTo(centerX + i * bottomStep, height);
  }
  ctx.stroke();

  // Scrolling horizontal lines
  for (let y = 0; y < spanY; y += 28) {
    const progress = ((y + gridOffset) % spanY) / spanY;
    const py = horizonY + Math.pow(progress, 1.7) * spanY;
    ctx.globalAlpha = progress * 0.85;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(width, py);
    ctx.stroke();
  }
  ctx.restore();
}
