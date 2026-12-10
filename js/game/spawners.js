/* NEON STARFALL | js/game/spawners.js | Spawners: orbs, hazards (seeker / splitter / slingshot / meteor), lasers, vortices */

function spawnOrb() {
  const margin = Math.min(44, width * 0.12);
  const x = margin + Math.random() * Math.max(20, width - margin * 2);
  const y = -24;
  const isGolden = Math.random() < Math.min(0.36, 0.14 + getAug('golden_luck') * 0.06);
  orbs.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 36,
    vy: (isGolden ? 135 : 90) + Math.random() * 50 + wave * 5,
    r: isGolden ? 12 : 10,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (2.2 + Math.random() * 1.8),
    golden: isGolden
  });
}

function spawnHazard() {
  const isHard = difficulty === 'hard';
  const speedScale = getDesktopSpeedScale();
  const roll = Math.random();
  // Lv1: Meteors only | Lv2+: +Seekers | Lv4+: +Lasers | Lv6+: +Splitters | Lv8+: +Vortex | Lv10+: +Slingshot
  const seekerChance = wave >= 2
    ? Math.min(isHard ? 0.30 : 0.25, (isHard ? 0.14 : 0.09) + (wave - 2) * (isHard ? 0.04 : 0.032))
    : 0;
  const splitterChance = wave >= 6
    ? Math.min(isHard ? 0.22 : 0.18, (isHard ? 0.12 : 0.09) + (wave - 6) * (isHard ? 0.032 : 0.028))
    : 0;
  const slingshotChance = wave >= 10
    ? Math.min(isHard ? 0.23 : 0.19, (isHard ? 0.16 : 0.13) + (wave - 10) * (isHard ? 0.018 : 0.015))
    : 0;

  const maxSeekers = isHard ? 10 : 8;
  const maxSlingshots = width < 560 ? 2 : (isHard ? 3 : 2);
  let activeSeekers = 0;
  let activeSlingshots = 0;
  if (seekerChance > 0 || slingshotChance > 0) {
    for (let i = 0; i < hazards.length; i++) {
      const hz = hazards[i];
      if (!hz) continue;
      if (hz.type === 'seeker') activeSeekers++;
      else if (hz.type === 'slingshot') activeSlingshots++;
    }
  }
  const effectiveSeekerChance = activeSeekers < maxSeekers ? seekerChance : 0;
  const effectiveSlingshotChance = activeSlingshots < maxSlingshots ? slingshotChance : 0;

  if (roll < effectiveSeekerChance) {
    // Seeker Drone from top or sides with individualized flight parameters & finite pursuit duration
    const fromTop = Math.random() < 0.65;
    const x = fromTop ? Math.random() * width : (Math.random() < 0.5 ? -24 : width + 24);
    const y = fromTop ? -24 : Math.random() * (height * 0.45);
    const baseSpeed = ((isHard ? 168 : 122) + wave * (isHard ? 9 : 8)) * speedScale;
    const speedMult = 0.86 + Math.random() * 0.29; // ±15% speed variance
    const baseTurn = isHard ? 2.0 : 1.8;
    const turnRate = baseTurn * (0.76 + Math.random() * 0.52); // Agile vs sweeping turn arcs
    const life = (isHard ? 7.6 : 6.8) + Math.random() * 2.8; // Finite pursuit duration -> exits naturally
    hazards.push({
      type: 'seeker',
      x,
      y,
      vx: (Math.random() - 0.5) * 44,
      vy: (isHard ? 105 : 98) * speedScale,
      speed: baseSpeed * speedMult,
      turnRate,
      flankAngle: (Math.random() - 0.5) * 0.52, // Subtle left/right flank approach angle
      leadTime: Math.random() * 0.26, // Mild predictive lead variance
      weaveAmp: 0.09 + Math.random() * 0.15, // Organic S-curve sway amplitude
      weaveFreq: 2.2 + Math.random() * 2.0,
      weavePhase: Math.random() * Math.PI * 2,
      life,
      maxLife: life,
      exiting: false,
      exitVx: 0,
      exitVy: 0,
      exitTimer: 0,
      r: 14,
      rot: 0,
      color: '#f43f5e'
    });
  } else if (roll < effectiveSeekerChance + splitterChance) {
    // Cluster Splitter Mine: drifts in, charges up, detonates into radial plasma bolts
    const margin = Math.min(70, width * 0.18);
    const x = margin + Math.random() * Math.max(40, width - margin * 2);
    const targetY = height * (0.22 + Math.random() * 0.34);
    const baseFuse = isHard ? 2.05 : 2.65;
    const fuse = !isHard && wave >= 20
      ? Math.max(1.15, baseFuse - (wave - 19) * 0.03)
      : baseFuse;
    hazards.push({
      type: 'splitter',
      x,
      y: -26,
      vx: (Math.random() - 0.5) * 40,
      vy: (isHard ? 112 : 102) + wave * 6.5,
      targetY,
      r: 16,
      rot: 0,
      fuse,
      maxFuse: fuse,
      color: '#c084fc'
    });
  } else if (roll < effectiveSeekerChance + splitterChance + effectiveSlingshotChance) {
    spawnSlingshotMissile();
  } else {
    // Plasma Meteor
    const r = 13 + Math.random() * 14;
    const fromSide = Math.random() < 0.22 && wave >= 2;
    let x, y, vx, vy;
    const baseSpeed = ((isHard ? 162 : 115) + wave * (isHard ? 12 : 11)) * speedScale;
    if (fromSide) {
      const left = Math.random() < 0.5;
      x = left ? -r - 10 : width + r + 10;
      y = 40 + Math.random() * (height * 0.55);
      vx = (left ? 1 : -1) * (baseSpeed * (0.75 + Math.random() * 0.35));
      vy = (Math.random() * 0.45 + 0.15) * baseSpeed;
    } else {
      x = r + Math.random() * Math.max(20, width - r * 2);
      y = -r - 12;
      vx = (Math.random() - 0.5) * (50 + wave * 6);
      vy = baseSpeed * (0.85 + Math.random() * 0.4);
    }

    // Precompute jagged polygon vertices (vx, vy) once at spawn
    const sides = 7 + Math.floor(Math.random() * 3);
    const verts = [];
    for (let i = 0; i < sides; i++) {
      const ang = (i / sides) * Math.PI * 2;
      const dist = r * (0.72 + Math.random() * 0.36);
      verts.push({ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist });
    }

    hazards.push({
      type: 'meteor',
      x,
      y,
      vx,
      vy,
      r,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 3.2,
      verts,
      color: Math.random() < 0.5 ? '#fb7185' : '#ff5a36'
    });
  }
}

function spawnLaser() {
  const isHard = difficulty === 'hard';
  // Aim through player's current position with horizontal, vertical, or diagonal sweep
  const modes = ['horizontal', 'vertical', 'diagonal'];
  const mode = modes[Math.floor(Math.random() * modes.length)];
  let x1, y1, x2, y2;
  if (mode === 'horizontal') {
    const y = Math.max(70, Math.min(height - 70, player.y + (Math.random() - 0.5) * 60));
    x1 = -20; y1 = y; x2 = width + 20; y2 = y;
  } else if (mode === 'vertical') {
    const x = Math.max(70, Math.min(width - 70, player.x + (Math.random() - 0.5) * 60));
    x1 = x; y1 = -20; x2 = x; y2 = height + 20;
  } else {
    const angle = Math.atan2(player.y - height * 0.5, player.x - width * 0.5) + (Math.random() < 0.5 ? 0.55 : -0.55);
    const len = Math.hypot(width, height) * 1.2;
    const cx = player.x;
    const cy = player.y;
    x1 = cx - Math.cos(angle) * len;
    y1 = cy - Math.sin(angle) * len;
    x2 = cx + Math.cos(angle) * len;
    y2 = cy + Math.sin(angle) * len;
  }

  lasers.push({
    x1, y1, x2, y2,
    phase: 'telegraph', // 'telegraph' -> 'firing' -> 'fade'
    timer: isHard ? 1.05 : 1.40,
    maxTelegraph: isHard ? 1.05 : 1.40,
    fireDuration: isHard ? 0.45 : 0.42,
    width: isHard ? 24 : 19
  });
  sfxLaserCharge();
}

function spawnVortex() {
  const isHard = difficulty === 'hard';
  const minDim = Math.min(width, height);
  const sizeScale = Math.max(0.62, Math.min(1.0, minDim / 620));
  const marginX = Math.min(90, width * 0.22);
  const marginY = Math.min(110, height * 0.18);

  // Spawn away from player so it never instantly kills
  let x = width * 0.5;
  let y = height * 0.45;
  const safeDist = Math.min(150, minDim * 0.36);
  for (let tries = 0; tries < 8; tries++) {
    const cx = marginX + Math.random() * Math.max(40, width - marginX * 2);
    const cy = marginY + Math.random() * Math.max(60, height - marginY * 2.2);
    if (Math.hypot(cx - player.x, cy - player.y) > safeDist) {
      x = cx;
      y = cy;
      break;
    }
  }
  vortices.push({
    x,
    y,
    phase: 'forming', // 'forming' -> 'active' -> 'collapse'
    timer: 1.0,
    maxForming: 1.0,
    activeDuration: isHard ? 4.4 : 3.8,
    pullRadius: Math.round((isHard ? 250 : 210) * sizeScale),
    coreRadius: Math.round(20 * sizeScale),
    strength: isHard ? 265 : 195,
    rot: 0
  });
  sfxVortex();
  addFloatText(x, y - 36, '⚠ GRAVITY RIFT', '#a855f7', 13);
}

function spawnSlingshotMissile() {
  const isHard = difficulty === 'hard';
  const speedScale = getDesktopSpeedScale();
  const minDim = Math.min(width, height);
  const baseOrbitR = Math.max(104, Math.min(176, minDim * 0.25));
  const orbitR = baseOrbitR * (0.88 + Math.random() * 0.24);
  const rawSpeed = ((isHard ? 430 : 355) + Math.max(0, wave - 10) * (isHard ? 14 : 11)) * speedScale;
  const speed = Math.min((isHard ? 610 : 535) * speedScale, rawSpeed) * (0.94 + Math.random() * 0.12);

  // Choose an off-screen edge point with ample runway for a visible gravity curve-in
  let x = width * 0.5;
  let y = -28;
  const minSpawnDist = Math.max(orbitR * 1.85, minDim * 0.36);
  for (let tries = 0; tries < 8; tries++) {
    const edgeRoll = Math.random();
    let cx, cy;
    if (edgeRoll < 0.44) {
      cx = 30 + Math.random() * Math.max(20, width - 60);
      cy = -28;
    } else if (edgeRoll < 0.68) {
      cx = -28;
      cy = 30 + Math.random() * Math.max(20, height * 0.72);
    } else if (edgeRoll < 0.92) {
      cx = width + 28;
      cy = 30 + Math.random() * Math.max(20, height * 0.72);
    } else {
      cx = 30 + Math.random() * Math.max(20, width - 60);
      cy = height + 28;
    }
    x = cx;
    y = cy;
    if (Math.hypot(player.x - cx, player.y - cy) >= minSpawnDist) break;
  }

  // Aim tangentially past the player (grazing impact parameter) so gravity bends it into a wide 1-lap orbit
  const dx = player.x - x;
  const dy = player.y - y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / dist;
  const uy = dy / dist;
  const orbitDir = Math.random() < 0.5 ? 1 : -1;
  const tx = -uy * orbitDir;
  const ty = ux * orbitDir;
  const impactParam = orbitR * (1.38 + Math.random() * 0.14);
  const aimX = player.x + tx * impactParam;
  const aimY = player.y + ty * impactParam;
  const adx = aimX - x;
  const ady = aimY - y;
  const aLen = Math.max(1, Math.hypot(adx, ady));
  const vx = (adx / aLen) * speed;
  const vy = (ady / aLen) * speed;

  const initRelAngle = Math.atan2(y - player.y, x - player.x);
  hazards.push({
    type: 'slingshot',
    x,
    y,
    vx,
    vy,
    speed,
    orbitR,
    orbitDir,
    orbitPhase: 'gravity', // 'gravity' -> 'release'
    captured: false,
    sweptAngle: 0,
    targetSweep: Math.PI * (1.92 + Math.random() * 0.24), // ~1 full revolution around player
    lastOrbitAngle: initRelAngle,
    captureTime: 0,
    totalTime: 0,
    releaseFade: 0,
    trail: [],
    trailHead: 0,
    r: 11,
    rot: Math.atan2(vy, vx),
    color: '#ff2e88'
  });

  const edgeX = Math.max(8, Math.min(width - 8, x));
  const edgeY = Math.max(8, Math.min(height - 8, y));
  addShockwave(edgeX, edgeY, 46, '#ff2e88', 2.4);
  if (typeof sfxSlingshot === 'function') sfxSlingshot();
}
