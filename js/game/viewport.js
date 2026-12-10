/* NEON STARFALL | js/game/viewport.js | Backdrop (stars, nebulae) setup, viewport difficulty scaling, and canvas resize */

const REF_VIEWPORT_AREA = 1280 * 800;

function getDesktopBoostRatio() {
  // 0 on mobile/small screens (<= 768px wide), smoothly ramps to 1 on desktop (>= 1024px wide)
  return Math.max(0, Math.min(1, (width - 768) / 256));
}

function getViewportHazardScale() {
  const area = Math.max(1, width * height);
  const base = Math.pow(area / REF_VIEWPORT_AREA, 0.72);
  const desktopRatio = getDesktopBoostRatio();
  // Mobile (<=768px): +6% spawn density/rate; smoothly blends to Desktop (+58%) at >=1024px
  const scaleBoost = 1.06 + desktopRatio * 0.52;
  const minFloor = 0.42 * 1.06;
  return Math.max(minFloor, Math.min(2.00, base * scaleBoost));
}

function getDesktopSpeedScale() {
  // Mobile (<=768px): 1.04x (+4% speed), smoothly ramps to Desktop 1.24x (+24%) at >=1024px
  // Combined with +6% spawn density/rate -> ~+10.2% mobile difficulty with zero desktop change
  return 1.04 + getDesktopBoostRatio() * 0.20;
}

function initBackdrop() {
  stars = [];
  const count = Math.min(180, Math.max(70, Math.floor((width * height) / 7800)));
  for (let i = 0; i < count; i++) {
    const layer = Math.random() < 0.55 ? 1 : (Math.random() < 0.75 ? 2 : 3);
    const hue = Math.random() < 0.7 ? 205 : (Math.random() < 0.5 ? 285 : 42);
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: layer === 1 ? 0.9 + Math.random() * 0.7 : layer === 2 ? 1.4 + Math.random() * 1.0 : 2.1 + Math.random() * 1.2,
      speed: layer === 1 ? 18 : layer === 2 ? 42 : 85,
      twinkle: Math.random() * Math.PI * 2,
      color: `hsl(${hue}, 90%, 88%)`
    });
  }

  // Sort stars by color once so render() only switches ctx.fillStyle 3 times instead of 180 times/frame
  stars.sort((a, b) => (a.color < b.color ? -1 : (a.color > b.color ? 1 : 0)));

  const maxDim = Math.max(width, height);
  const nebulaDefs = [
    { x: width * 0.22, y: height * 0.28, r: maxDim * 0.36, color: 'rgba(56, 189, 248, 0.13)', dx: 6, dy: 4 },
    { x: width * 0.78, y: height * 0.34, r: maxDim * 0.38, color: 'rgba(168, 85, 247, 0.14)', dx: -5, dy: 5 },
    { x: width * 0.52, y: height * 0.78, r: maxDim * 0.34, color: 'rgba(244, 63, 94, 0.11)', dx: 4, dy: -4 }
  ];
  nebulae = nebulaDefs.map((n) => ({
    ...n,
    sprite: typeof buildNebulaSprite === 'function' ? buildNebulaSprite(n.r, n.color) : null
  }));
}

function refreshCanvasRect() {
  if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return;
  const r = canvas.getBoundingClientRect();
  canvasRectLeft = r.left || 0;
  canvasRectTop = r.top || 0;
  canvasRectReady = true;
}

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const nextW = Math.max(320, rect.width);
  const nextH = Math.max(320, rect.height);
  const maxDpr = nextW <= 768 ? 1.5 : 2;
  const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const sizeChanged = nextW !== width || nextH !== height || nextDpr !== dpr;

  width = nextW;
  height = nextH;
  dpr = nextDpr;
  refreshCanvasRect();
  pauseFrameRendered = false;

  if (!sizeChanged && stars.length > 0) {
    return;
  }

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (state === 'start') {
    player.x = width * 0.5;
    player.y = height * 0.62;
    pointer.x = player.x;
    pointer.y = player.y;
  } else {
    player.x = Math.max(24, Math.min(width - 24, player.x));
    player.y = Math.max(24, Math.min(height - 24, player.y));
  }

  initBackdrop();
  render(0);
}
