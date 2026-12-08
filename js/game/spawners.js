/* NEON STARFALL | js/game/spawners.js | Spawners: orbs, hazards (seeker / splitter / meteor), lasers, vortices */

function spawnOrb() {
  const margin = 44;
  const x = margin + Math.random() * (width - margin * 2);
  const y = -24;
  const isGolden = Math.random() < Math.min(0.36, 0.14 + getAug('golden_luck') * 0.06);
  orbs.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 40,
    vy: (isGolden ? 145 : 95) + Math.random() * 55 + wave * 6,
    r: isGolden ? 12 : 10,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (2.2 + Math.random() * 1.8),
    golden: isGolden
  });
}

function spawnHazard() {
  const isHard = difficulty === 'hard';
  const roll = Math.random();
  // Lv1: Meteors only | Lv2+: +Seekers | Lv3+: +Lasers | Lv4+: +Splitters | Lv5+: +Vortex
  const seekerChance = wave >= 2 ? Math.min(0.32, 0.12 + (wave - 2) * 0.05 + (isHard ? 0.05 : 0)) : 0;
  const splitterChance = wave >= 4 ? Math.min(0.24, 0.12 + (wave - 4) * 0.04 + (isHard ? 0.04 : 0)) : 0;

  if (roll < seekerChance) {
    // Seeker Drone from top or sides
    const fromTop = Math.random() < 0.65;
    const x = fromTop ? Math.random() * width : (Math.random() < 0.5 ? -24 : width + 24);
    const y = fromTop ? -24 : Math.random() * (height * 0.45);
    hazards.push({
      type: 'seeker',
      x,
      y,
      vx: 0,
      vy: 110,
      speed: (isHard ? 190 : 145) + wave * 11,
      r: 14,
      rot: 0,
      color: '#f43f5e'
    });
  } else if (roll < seekerChance + splitterChance) {
    // Cluster Splitter Mine: drifts in, charges up, detonates into radial plasma bolts
    const margin = 70;
    const x = margin + Math.random() * (width - margin * 2);
    const targetY = height * (0.22 + Math.random() * 0.34);
    const fuse = isHard ? 1.95 : 2.35;
    hazards.push({
      type: 'splitter',
      x,
      y: -26,
      vx: (Math.random() - 0.5) * 45,
      vy: 115 + wave * 8,
      targetY,
      r: 16,
      rot: 0,
      fuse,
      maxFuse: fuse,
      color: '#c084fc'
    });
  } else {
    // Plasma Meteor
    const r = 14 + Math.random() * 16;
    const fromSide = Math.random() < 0.25 && wave >= 2;
    let x, y, vx, vy;
    const baseSpeed = (isHard ? 185 : 135) + wave * 16;
    if (fromSide) {
      const left = Math.random() < 0.5;
      x = left ? -r - 10 : width + r + 10;
      y = 40 + Math.random() * (height * 0.55);
      vx = (left ? 1 : -1) * (baseSpeed * (0.75 + Math.random() * 0.4));
      vy = (Math.random() * 0.5 + 0.15) * baseSpeed;
    } else {
      x = r + Math.random() * (width - r * 2);
      y = -r - 12;
      vx = (Math.random() - 0.5) * (70 + wave * 10);
      vy = baseSpeed * (0.85 + Math.random() * 0.45);
    }

    // Jagged polygon vertices
    const sides = 7 + Math.floor(Math.random() * 3);
    const verts = [];
    for (let i = 0; i < sides; i++) {
      const ang = (i / sides) * Math.PI * 2;
      const dist = r * (0.72 + Math.random() * 0.36);
      verts.push({ ang, dist });
    }

    hazards.push({
      type: 'meteor',
      x,
      y,
      vx,
      vy,
      r,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 3.8,
      verts,
      color: Math.random() < 0.5 ? '#fb7185' : '#fb923c'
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
    timer: isHard ? 0.95 : 1.2,
    maxTelegraph: isHard ? 0.95 : 1.2,
    fireDuration: 0.48,
    width: isHard ? 26 : 22
  });
  sfxLaserCharge();
}

function spawnVortex() {
  const isHard = difficulty === 'hard';
  // Spawn away from player so it never instantly kills
  let x = width * 0.5;
  let y = height * 0.45;
  for (let tries = 0; tries < 8; tries++) {
    const cx = 90 + Math.random() * (width - 180);
    const cy = 110 + Math.random() * (height - 240);
    if (Math.hypot(cx - player.x, cy - player.y) > 150) {
      x = cx;
      y = cy;
      break;
    }
  }
  vortices.push({
    x,
    y,
    phase: 'forming', // 'forming' -> 'active' -> 'collapse'
    timer: 0.85,
    activeDuration: isHard ? 4.8 : 4.0,
    pullRadius: isHard ? 270 : 230,
    coreRadius: 22,
    strength: isHard ? 320 : 250,
    rot: 0
  });
  sfxVortex();
  addFloatText(x, y - 36, '⚠ GRAVITY RIFT', '#a855f7', 13);
}
