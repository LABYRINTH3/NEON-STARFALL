/* NEON STARFALL | js/game/effects.js | Visual effect emitters: particles, shockwaves, floating text */

function spawnParticles(x, y, color, count, speedMin, speedMax, sizeMin = 2, sizeMax = 4.5) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: sizeMin + Math.random() * (sizeMax - sizeMin),
      color,
      life: 0.45 + Math.random() * 0.45,
      maxLife: 0.9
    });
  }
}

function addShockwave(x, y, maxR, color, lineWidth = 4) {
  shockwaves.push({
    x,
    y,
    r: 8,
    maxR,
    color,
    lineWidth,
    alpha: 1
  });
}

function addFloatText(x, y, text, color = '#ffffff', size = 15) {
  floatTexts.push({
    x,
    y,
    text,
    color,
    size,
    vy: -48,
    life: 0.95,
    maxLife: 0.95
  });
}
