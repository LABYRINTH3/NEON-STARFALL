/* NEON STARFALL | js/game/effects.js | Pooled visual effect emitters & O(1) swap-and-pop helpers */

const MAX_PARTICLES = 260;
const MAX_SHOCKWAVES = 40;
const MAX_FLOAT_TEXTS = 32;
const particlePool = [];

function removeAtFast(arr, index) {
  const last = arr.length - 1;
  if (index !== last) {
    arr[index] = arr[last];
  }
  arr.pop();
}

function removeParticleAt(index) {
  const last = particles.length - 1;
  const dead = particles[index];
  if (index !== last) {
    particles[index] = particles[last];
  }
  particles.pop();
  if (dead && particlePool.length < MAX_PARTICLES) {
    particlePool.push(dead);
  }
}

function pushParticle(x, y, vx, vy, size, color, life, maxLife) {
  let p;
  if (particles.length >= MAX_PARTICLES) {
    // Recycle oldest slot in-place when at cap (O(1), zero allocation)
    p = particles[0];
    const lastIdx = particles.length - 1;
    particles[0] = particles[lastIdx];
    particles[lastIdx] = p;
  } else if (particlePool.length > 0) {
    p = particlePool.pop();
    particles.push(p);
  } else {
    p = { x: 0, y: 0, vx: 0, vy: 0, size: 0, color: '', life: 0, maxLife: 1 };
    particles.push(p);
  }
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.size = size;
  p.color = color;
  p.life = life;
  p.maxLife = maxLife;
}

function pushPlayerTrail(x, y, maxLen = 22) {
  if (player.trail.length >= maxLen) {
    const recycled = player.trail.shift();
    recycled.x = x;
    recycled.y = y;
    player.trail.push(recycled);
  } else {
    player.trail.push({ x, y });
  }
}

function spawnParticles(x, y, color, count, speedMin, speedMax, sizeMin = 2, sizeMax = 4.5) {
  const spdSpan = speedMax - speedMin;
  const sizeSpan = sizeMax - sizeMin;
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = speedMin + Math.random() * spdSpan;
    pushParticle(
      x,
      y,
      Math.cos(ang) * spd,
      Math.sin(ang) * spd,
      sizeMin + Math.random() * sizeSpan,
      color,
      0.45 + Math.random() * 0.45,
      0.9
    );
  }
}

function addShockwave(x, y, maxR, color, lineWidth = 4) {
  shockwaves.push({
    x,
    y,
    r: 8,
    maxR: Math.max(8, maxR),
    color,
    lineWidth,
    alpha: 1
  });
  if (shockwaves.length > MAX_SHOCKWAVES) {
    shockwaves.splice(0, shockwaves.length - MAX_SHOCKWAVES);
  }
}

function addFloatText(x, y, text, color = '#ffffff', size = 15) {
  floatTexts.push({
    x,
    y,
    text,
    color,
    size,
    font: `800 ${size}px Inter, sans-serif`,
    vy: -48,
    life: 0.95,
    maxLife: 0.95
  });
  if (floatTexts.length > MAX_FLOAT_TEXTS) {
    floatTexts.splice(0, floatTexts.length - MAX_FLOAT_TEXTS);
  }
}
