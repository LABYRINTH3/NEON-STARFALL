/* NEON STARFALL | js/game/effects.js | Pooled visual effect emitters & O(1) swap-and-pop helpers */

const MAX_PARTICLES = 260;
const MAX_SHOCKWAVES = 40;
const MAX_FLOAT_TEXTS = 32;
const particlePool = [];
const shockwavePool = [];
const floatTextPool = [];
const floatFontCache = Object.create(null);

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
  const tr = player.trail;
  if (tr.length < maxLen) {
    tr.push({ x, y });
    player.trailHead = 0;
  } else {
    const head = (player.trailHead || 0) % maxLen;
    const slot = tr[head];
    slot.x = x;
    slot.y = y;
    player.trailHead = head + 1 === maxLen ? 0 : head + 1;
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

function removeShockwaveAt(index) {
  const last = shockwaves.length - 1;
  const dead = shockwaves[index];
  if (index !== last) {
    shockwaves[index] = shockwaves[last];
  }
  shockwaves.pop();
  if (dead && shockwavePool.length < MAX_SHOCKWAVES) {
    shockwavePool.push(dead);
  }
}

function addShockwave(x, y, maxR, color, lineWidth = 4) {
  let sw;
  if (shockwaves.length >= MAX_SHOCKWAVES) {
    sw = shockwaves[0];
    const lastIdx = shockwaves.length - 1;
    shockwaves[0] = shockwaves[lastIdx];
    shockwaves[lastIdx] = sw;
  } else if (shockwavePool.length > 0) {
    sw = shockwavePool.pop();
    shockwaves.push(sw);
  } else {
    sw = { x: 0, y: 0, r: 8, maxR: 8, color: '#ffffff', lineWidth: 4, alpha: 1 };
    shockwaves.push(sw);
  }
  sw.x = x;
  sw.y = y;
  sw.r = 8;
  sw.maxR = Math.max(8, maxR);
  sw.color = color;
  sw.lineWidth = lineWidth;
  sw.alpha = 1;
}

function removeFloatTextAt(index) {
  const last = floatTexts.length - 1;
  const dead = floatTexts[index];
  if (index !== last) {
    floatTexts[index] = floatTexts[last];
  }
  floatTexts.pop();
  if (dead && floatTextPool.length < MAX_FLOAT_TEXTS) {
    floatTextPool.push(dead);
  }
}

function addFloatText(x, y, text, color = '#ffffff', size = 15) {
  let font = floatFontCache[size];
  if (!font) {
    font = `800 ${size}px Inter, sans-serif`;
    floatFontCache[size] = font;
  }
  let ft;
  if (floatTexts.length >= MAX_FLOAT_TEXTS) {
    ft = floatTexts[0];
    const lastIdx = floatTexts.length - 1;
    floatTexts[0] = floatTexts[lastIdx];
    floatTexts[lastIdx] = ft;
  } else if (floatTextPool.length > 0) {
    ft = floatTextPool.pop();
    floatTexts.push(ft);
  } else {
    ft = { x: 0, y: 0, text: '', color: '#ffffff', size: 15, font: '', vy: -48, life: 0.95, maxLife: 0.95 };
    floatTexts.push(ft);
  }
  ft.x = x;
  ft.y = y;
  ft.text = text;
  ft.color = color;
  ft.size = size;
  ft.font = font;
  ft.vy = -48;
  ft.life = 0.95;
  ft.maxLife = 0.95;
}
