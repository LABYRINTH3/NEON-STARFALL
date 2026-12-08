/* NEON STARFALL | js/render/grid.js | Perspective synth grid */

function drawSynthGrid() {
  const horizonY = height * 0.62;
  ctx.save();
  ctx.strokeStyle = overdriveTimer > 0 ? 'rgba(251, 191, 36, 0.13)' : 'rgba(56, 189, 248, 0.10)';
  ctx.lineWidth = 1;

  // Perspective vertical lines
  const centerX = width * 0.5;
  const lines = 12;
  for (let i = -lines; i <= lines; i++) {
    const topX = centerX + i * (width / 16);
    const bottomX = centerX + i * (width / 5.5);
    ctx.beginPath();
    ctx.moveTo(topX, horizonY);
    ctx.lineTo(bottomX, height);
    ctx.stroke();
  }

  // Scrolling horizontal lines
  for (let y = 0; y < height - horizonY; y += 28) {
    const progress = ((y + gridOffset) % (height - horizonY)) / (height - horizonY);
    const py = horizonY + Math.pow(progress, 1.7) * (height - horizonY);
    ctx.globalAlpha = progress * 0.85;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(width, py);
    ctx.stroke();
  }
  ctx.restore();
}
