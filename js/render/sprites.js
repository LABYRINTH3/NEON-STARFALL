/* NEON STARFALL | js/render/sprites.js | Pre-rendered offscreen glow sprites & cached gradients for fast 60fps Canvas 2D */

const glowSpriteCache = new Map();
const dotSpriteCache = new Map();
const nebulaSpriteCache = new Map();
let cachedBgGrad = null;
let cachedBgGradHeight = 0;
let cachedOrbSprites = null;

function createOffscreenCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function getGlowSprite(color) {
  let sprite = glowSpriteCache.get(color);
  if (sprite) return sprite;

  const size = 96;
  const half = size * 0.5;
  sprite = createOffscreenCanvas(size, size);
  const sctx = sprite.getContext('2d');
  if (sctx) {
    const g = sctx.createRadialGradient(half, half, 2, half, half, half);
    g.addColorStop(0, color);
    g.addColorStop(0.38, color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.globalAlpha = 0.55;
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, size, size);
  }
  glowSpriteCache.set(color, sprite);
  return sprite;
}

function getDotSprite(color) {
  let sprite = dotSpriteCache.get(color);
  if (sprite) return sprite;

  // Crisp 16x16 anti-aliased disc sprite for hardware-blitted large stars & particles (zero per-frame arc tessellation)
  const size = 16;
  const half = size * 0.5;
  sprite = createOffscreenCanvas(size, size);
  const sctx = sprite.getContext('2d');
  if (sctx) {
    sctx.fillStyle = color;
    sctx.beginPath();
    sctx.arc(half, half, half - 0.8, 0, Math.PI * 2);
    sctx.fill();
  }
  dotSpriteCache.set(color, sprite);
  return sprite;
}

function drawGlow(x, y, radius, color, alpha = 1) {
  const sprite = getGlowSprite(color);
  const d = radius * 2;
  if (alpha < 0.99) {
    const prev = ctx.globalAlpha;
    ctx.globalAlpha = prev * alpha;
    ctx.drawImage(sprite, x - radius, y - radius, d, d);
    ctx.globalAlpha = prev;
  } else {
    ctx.drawImage(sprite, x - radius, y - radius, d, d);
  }
}

function buildOrbSprite(isGolden) {
  const r = isGolden ? 12 : 10;
  const pad = Math.ceil(r * 2.8);
  const size = pad * 2;
  const c = createOffscreenCanvas(size, size);
  const sctx = c.getContext('2d');
  if (!sctx) return c;

  const halo = sctx.createRadialGradient(pad, pad, 2, pad, pad, r * 2.5);
  halo.addColorStop(0, isGolden ? 'rgba(253, 224, 71, 0.82)' : 'rgba(34, 211, 238, 0.72)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sctx.fillStyle = halo;
  sctx.beginPath();
  sctx.arc(pad, pad, r * 2.5, 0, Math.PI * 2);
  sctx.fill();

  const coreG = sctx.createRadialGradient(pad, pad, 1, pad, pad, r * 0.92);
  coreG.addColorStop(0, '#ffffff');
  coreG.addColorStop(0.55, isGolden ? '#fef08a' : '#67e8f9');
  coreG.addColorStop(1, isGolden ? '#facc15' : '#06b6d4');
  sctx.fillStyle = coreG;
  sctx.beginPath();
  sctx.arc(pad, pad, r * 0.88, 0, Math.PI * 2);
  sctx.fill();

  return { canvas: c, half: pad };
}

function getOrbSprite(isGolden) {
  if (!cachedOrbSprites) {
    cachedOrbSprites = {
      normal: buildOrbSprite(false),
      golden: buildOrbSprite(true)
    };
  }
  return isGolden ? cachedOrbSprites.golden : cachedOrbSprites.normal;
}

function buildNebulaSprite(r, color) {
  let cached = nebulaSpriteCache.get(color);
  if (cached) return cached;

  // Bake nebula radial gradient once per color at modest resolution (192x192) and reuse across resizes
  const size = 192;
  const half = size * 0.5;
  const c = createOffscreenCanvas(size, size);
  const sctx = c.getContext('2d');
  if (sctx) {
    const g = sctx.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, size, size);
  }
  nebulaSpriteCache.set(color, c);
  return c;
}

function getBackgroundGradient() {
  if (!cachedBgGrad || cachedBgGradHeight !== height) {
    cachedBgGradHeight = height;
    cachedBgGrad = ctx.createLinearGradient(0, 0, 0, height);
    cachedBgGrad.addColorStop(0, '#040614');
    cachedBgGrad.addColorStop(0.55, '#090e28');
    cachedBgGrad.addColorStop(1, '#120a2a');
  }
  return cachedBgGrad;
}
