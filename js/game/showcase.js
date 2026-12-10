/* NEON STARFALL | js/game/showcase.js | Silent live gameplay attract-mode backdrop on the landing screen */

const showcaseState = {
  seeded: false,
  time: 0,
  orbTimer: 0.4,
  hazardTimer: 0.6,
  laserTimer: 3.4,
  vortexTimer: 5.5,
  novaTimer: 8.5
};

function makeShowcaseMeteorVerts(r) {
  const sides = 7 + Math.floor(Math.random() * 3);
  const verts = [];
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2;
    const dist = r * (0.74 + Math.random() * 0.34);
    verts.push({ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist });
  }
  return verts;
}

function spawnShowcaseOrb(initialY = null) {
  const margin = Math.min(48, width * 0.1);
  const x = margin + Math.random() * Math.max(40, width - margin * 2);
  const y = initialY !== null ? initialY : -22;
  const golden = Math.random() < 0.24;
  orbs.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 28,
    vy: (golden ? 96 : 68) + Math.random() * 34,
    r: golden ? 12 : 10,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (2.0 + Math.random() * 1.4),
    golden
  });
}

function spawnShowcaseHazard(forcedType = null, initialPos = null) {
  const roll = Math.random();
  const type = forcedType || (roll < 0.17 ? 'seeker' : (roll < 0.31 ? 'splitter' : 'meteor'));

  if (type === 'seeker') {
    const fromTop = initialPos ? false : Math.random() < 0.65;
    const x = initialPos ? initialPos.x : (fromTop ? Math.random() * width : (Math.random() < 0.5 ? -20 : width + 20));
    const y = initialPos ? initialPos.y : (fromTop ? -20 : Math.random() * height * 0.45);
    hazards.push({
      type: 'seeker',
      x,
      y,
      vx: (Math.random() - 0.5) * 40,
      vy: 82,
      speed: 118,
      r: 14,
      rot: 0,
      color: '#f43f5e'
    });
    return;
  }

  if (type === 'splitter') {
    const margin = Math.min(80, width * 0.16);
    const x = initialPos ? initialPos.x : margin + Math.random() * Math.max(40, width - margin * 2);
    const y = initialPos ? initialPos.y : -24;
    const targetY = height * (0.20 + Math.random() * 0.30);
    const fuse = 2.7;
    hazards.push({
      type: 'splitter',
      x,
      y,
      vx: (Math.random() - 0.5) * 28,
      vy: 96,
      targetY,
      r: 16,
      rot: 0,
      fuse: initialPos ? 1.55 : fuse,
      maxFuse: fuse,
      color: '#c084fc'
    });
    return;
  }

  // Plasma Meteor
  const r = 13 + Math.random() * 13;
  const fromSide = !initialPos && Math.random() < 0.25;
  let x, y, vx, vy;
  const baseSpeed = 105 + Math.random() * 45;
  if (initialPos) {
    x = initialPos.x;
    y = initialPos.y;
    vx = (Math.random() - 0.5) * 44;
    vy = baseSpeed * 0.85;
  } else if (fromSide) {
    const left = Math.random() < 0.5;
    x = left ? -r - 8 : width + r + 8;
    y = 40 + Math.random() * (height * 0.52);
    vx = (left ? 1 : -1) * baseSpeed * 0.82;
    vy = baseSpeed * (0.22 + Math.random() * 0.35);
  } else {
    x = r + Math.random() * Math.max(20, width - r * 2);
    y = -r - 12;
    vx = (Math.random() - 0.5) * 46;
    vy = baseSpeed;
  }

  hazards.push({
    type: 'meteor',
    x,
    y,
    vx,
    vy,
    r,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 2.6,
    verts: makeShowcaseMeteorVerts(r),
    color: Math.random() < 0.5 ? '#fb7185' : '#ff5a36'
  });
}

function spawnShowcaseLaser() {
  if (lasers.length >= 1) return;
  const modes = ['horizontal', 'diagonal', 'vertical'];
  const mode = modes[Math.floor(Math.random() * modes.length)];
  let x1, y1, x2, y2;
  if (mode === 'horizontal') {
    const y = height * (0.22 + Math.random() * 0.54);
    x1 = -20; y1 = y; x2 = width + 20; y2 = y;
  } else if (mode === 'vertical') {
    const x = width * (0.22 + Math.random() * 0.56);
    x1 = x; y1 = -20; x2 = x; y2 = height + 20;
  } else {
    const cx = width * (0.35 + Math.random() * 0.30);
    const cy = height * (0.35 + Math.random() * 0.30);
    const ang = (Math.random() < 0.5 ? 0.42 : -0.42) + (Math.random() - 0.5) * 0.25;
    const len = Math.hypot(width, height) * 1.1;
    x1 = cx - Math.cos(ang) * len;
    y1 = cy - Math.sin(ang) * len;
    x2 = cx + Math.cos(ang) * len;
    y2 = cy + Math.sin(ang) * len;
  }
  lasers.push({
    x1, y1, x2, y2,
    phase: 'telegraph',
    timer: 1.5,
    maxTelegraph: 1.5,
    fireDuration: 0.42,
    width: 17
  });
}

function spawnShowcaseVortex(initial = false) {
  if (vortices.length >= 1) return;
  const minDim = Math.min(width, height);
  const sizeScale = Math.max(0.58, Math.min(0.92, minDim / 680));
  const x = width >= 900
    ? width * (0.44 + Math.random() * 0.14)
    : width * (0.72 + Math.random() * 0.14);
  const y = height * (0.20 + Math.random() * 0.24);
  vortices.push({
    x,
    y,
    phase: initial ? 'active' : 'forming',
    timer: initial ? 3.2 : 1.0,
    maxForming: 1.0,
    activeDuration: 4.2,
    pullRadius: Math.round(185 * sizeScale),
    coreRadius: Math.round(18 * sizeScale),
    strength: 120,
    rot: 0
  });
}

function triggerShowcaseNova() {
  const blastR = Math.max(width, height) * 0.34;
  addShockwave(player.x, player.y, blastR, '#c084fc', 7);
  addShockwave(player.x, player.y, blastR * 0.68, '#22d3ee', 4.5);
  spawnParticles(player.x, player.y, '#22d3ee', 24, 90, 320, 2, 4.5);
  spawnParticles(player.x, player.y, '#c084fc', 20, 70, 270, 2, 4.2);

  const blastRSq = blastR * blastR;
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    const dx = h.x - player.x;
    const dy = h.y - player.y;
    if (dx * dx + dy * dy <= blastRSq) {
      spawnParticles(h.x, h.y, '#fb7185', 10, 50, 200, 1.8, 3.8);
      addShockwave(h.x, h.y, h.r * 2.2, '#f43f5e', 2);
      removeAtFast(hazards, i);
    }
  }
}

function seedStartShowcase() {
  if (!width || !height) return;
  showcaseState.seeded = true;
  showcaseState.time = 0;
  showcaseState.orbTimer = 0.7;
  showcaseState.hazardTimer = 0.9;
  showcaseState.laserTimer = 2.8;
  showcaseState.vortexTimer = 5.5;
  showcaseState.novaTimer = 7.5;

  orbs = [];
  hazards = [];
  lasers = [];
  vortices = [];
  powerups = [];
  particles = [];
  shockwaves = [];
  floatTexts = [];
  overdriveTimer = 0;
  novaCharge = 45;
  player.invuln = 0;

  // Position starfighter in the open visual corridor between hero & console (desktop) or lower-center (mobile)
  const isWide = width >= 900;
  player.x = isWide ? width * 0.50 : width * 0.50;
  player.y = isWide ? height * 0.72 : height * 0.78;
  player.vx = 0;
  player.vy = 0;
  player.tilt = 0;
  player.trail = [];
  player.trailHead = 0;

  // Immediate first-frame visual richness tailored for wide vs vertical viewports
  const orbSpots = isWide
    ? [
        { x: 0.44, y: 0.34, g: true },
        { x: 0.58, y: 0.52, g: false },
        { x: 0.22, y: 0.16, g: false },
        { x: 0.80, y: 0.18, g: true },
        { x: 0.49, y: 0.84, g: false }
      ]
    : [
        { x: 0.14, y: 0.14, g: true },
        { x: 0.86, y: 0.17, g: false },
        { x: 0.12, y: 0.36, g: false },
        { x: 0.88, y: 0.38, g: true }
      ];
  for (let i = 0; i < orbSpots.length; i++) {
    const s = orbSpots[i];
    orbs.push({
      x: width * s.x,
      y: height * s.y,
      vx: (Math.random() - 0.5) * 20,
      vy: s.g ? 82 : 66,
      r: s.g ? 12 : 10,
      rot: i * 1.1,
      rotSpeed: (i % 2 === 0 ? 1 : -1) * 2.4,
      golden: s.g
    });
  }

  const meteorSpots = isWide
    ? [
        { x: 0.14, y: 0.22 },
        { x: 0.38, y: 0.15 },
        { x: 0.62, y: 0.18 },
        { x: 0.88, y: 0.24 },
        { x: 0.53, y: 0.46 },
        { x: 0.18, y: 0.80 }
      ]
    : [
        { x: 0.84, y: 0.10 },
        { x: 0.10, y: 0.24 },
        { x: 0.90, y: 0.28 },
        { x: 0.15, y: 0.92 }
      ];
  for (let i = 0; i < meteorSpots.length; i++) {
    spawnShowcaseHazard('meteor', { x: width * meteorSpots[i].x, y: height * meteorSpots[i].y });
  }
  spawnShowcaseHazard('seeker', { x: width * (isWide ? 0.34 : 0.86), y: height * (isWide ? 0.26 : 0.22) });
  spawnShowcaseHazard('splitter', { x: width * (isWide ? 0.60 : 0.18), y: height * (isWide ? 0.28 : 0.16) });
  spawnShowcaseVortex(true);

  // Subtle diagonal telegraph laser visible right away on wide viewports
  if (isWide) {
    lasers.push({
      x1: width * 0.28,
      y1: -20,
      x2: width * 0.74,
      y2: height + 20,
      phase: 'telegraph',
      timer: 1.15,
      maxTelegraph: 1.5,
      fireDuration: 0.4,
      width: 17
    });
  }

  // Warm up ship along a smooth orbital arc so the plasma trail curves naturally from frame 1
  player.vx = 95;
  player.vy = -25;
  for (let w = 0; w < 14; w++) {
    const dtStep = 1 / 60;
    showcaseState.time += dtStep;
    player.x += player.vx * dtStep;
    player.y += player.vy * dtStep;
    player.tilt = Math.max(-0.38, Math.min(0.38, player.vx * 0.0018));
    player.trail.push({ x: player.x, y: player.y + 11 });
  }
}

function updateStartShowcase(dt) {
  if (!showcaseState.seeded) {
    seedStartShowcase();
  }
  showcaseState.time += dt;

  // Keep player ship alive and smoothly weaving around hazards while gathering star cores
  const isWide = width >= 900;
  const homeX = width * (isWide ? 0.50 : 0.50) + Math.sin(showcaseState.time * 0.55) * Math.min(width * 0.18, 175);
  const homeY = height * (isWide ? 0.68 : 0.76) + Math.cos(showcaseState.time * 0.85) * Math.min(height * 0.11, 72);

  let targetX = homeX;
  let targetY = homeY;

  // Gently steer toward nearby star core
  let nearestOrb = null;
  let nearestOrbDistSq = 260 * 260;
  for (let i = 0; i < orbs.length; i++) {
    const o = orbs[i];
    if (o.y < height * 0.18 || o.y > height * 0.88) continue;
    const dx = o.x - player.x;
    const dy = o.y - player.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < nearestOrbDistSq) {
      nearestOrbDistSq = dSq;
      nearestOrb = o;
    }
  }
  if (nearestOrb) {
    targetX = targetX * 0.45 + nearestOrb.x * 0.55;
    targetY = targetY * 0.45 + nearestOrb.y * 0.55;
  }

  // Repel smoothly from incoming hazards & vortex cores
  let repelX = 0;
  let repelY = 0;
  let closeThreats = 0;
  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    const dx = player.x - h.x;
    const dy = player.y - h.y;
    const avoidR = h.r + 125;
    const distSq = dx * dx + dy * dy;
    if (distSq < avoidR * avoidR && distSq > 1) {
      const dist = Math.sqrt(distSq);
      const push = Math.pow(1 - dist / avoidR, 1.5) * 260;
      repelX += (dx / dist) * push;
      repelY += (dy / dist) * push;
      if (dist < 110) closeThreats++;
    }
  }
  for (let i = 0; i < vortices.length; i++) {
    const v = vortices[i];
    const dx = player.x - v.x;
    const dy = player.y - v.y;
    const vr = v.pullRadius + 60;
    const distSq = dx * dx + dy * dy;
    if (distSq < vr * vr && distSq > 1) {
      const dist = Math.sqrt(distSq);
      const push = (1 - dist / vr) * 220;
      repelX += (dx / dist) * push;
      repelY += (dy / dist) * push;
    }
  }

  const desiredX = Math.max(54, Math.min(width - 54, targetX + repelX));
  const desiredY = Math.max(height * 0.18, Math.min(height - 58, targetY + repelY));
  // Smooth inertial steering so the ship carves graceful arcs without sharp V-kinks
  const desiredVx = Math.max(-230, Math.min(230, (desiredX - player.x) * 2.4));
  const desiredVy = Math.max(-190, Math.min(190, (desiredY - player.y) * 2.4));
  const steer = 1 - Math.exp(-3.8 * dt);
  player.vx += (desiredVx - player.vx) * steer;
  player.vy += (desiredVy - player.vy) * steer;
  player.x = Math.max(46, Math.min(width - 46, player.x + player.vx * dt));
  player.y = Math.max(height * 0.16, Math.min(height - 50, player.y + player.vy * dt));
  const targetTilt = Math.max(-0.42, Math.min(0.42, player.vx * 0.0018));
  player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 8);
  pushPlayerTrail(player.x, player.y + 11, 22);

  // Periodic silent Nova Pulse demonstration
  showcaseState.novaTimer -= dt;
  if (showcaseState.novaTimer <= 0 || (closeThreats >= 3 && showcaseState.novaTimer < 5.5)) {
    triggerShowcaseNova();
    showcaseState.novaTimer = 9.0 + Math.random() * 3.5;
  }

  // Spawners (kept airy & readable for landing aesthetics)
  const maxOrbs = isWide ? 7 : 5;
  showcaseState.orbTimer -= dt;
  if (showcaseState.orbTimer <= 0) {
    if (orbs.length < maxOrbs) spawnShowcaseOrb();
    showcaseState.orbTimer = 1.05 + Math.random() * 0.45;
  }

  const maxHazards = isWide ? 11 : 7;
  showcaseState.hazardTimer -= dt;
  if (showcaseState.hazardTimer <= 0) {
    if (hazards.length < maxHazards) spawnShowcaseHazard();
    showcaseState.hazardTimer = isWide ? 1.15 : 1.55;
  }

  showcaseState.laserTimer -= dt;
  if (showcaseState.laserTimer <= 0) {
    spawnShowcaseLaser();
    showcaseState.laserTimer = 6.2 + Math.random() * 2.5;
  }

  showcaseState.vortexTimer -= dt;
  if (showcaseState.vortexTimer <= 0) {
    spawnShowcaseVortex(false);
    showcaseState.vortexTimer = 11.5 + Math.random() * 3.5;
  }

  // Update showcase orbs (velocity-steering magnetic pull & silent collection sparkles)
  const magRange = 135;
  const magRangeSq = magRange * magRange;
  const magSteer = 1 - Math.exp(-dt * 9.5);
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i];
    o.rot += o.rotSpeed * dt;
    const dx = player.x - o.x;
    const dy = player.y - o.y;
    const distSq = dx * dx + dy * dy;
    if (distSq < magRangeSq && distSq > 1) {
      const dist = Math.sqrt(distSq);
      const pullSpeed = 420 * (0.45 + 0.55 * (1 - dist / magRange));
      o.vx += ((dx / dist) * pullSpeed - o.vx) * magSteer;
      o.vy += ((dy / dist) * pullSpeed - o.vy) * magSteer;
    }
    o.x += o.vx * dt;
    o.y += o.vy * dt;

    const cdx = player.x - o.x;
    const cdy = player.y - o.y;
    const collectR = player.radius + o.r + 8;
    if (cdx * cdx + cdy * cdy < collectR * collectR) {
      const col = o.golden ? '#fde047' : '#22d3ee';
      spawnParticles(o.x, o.y, col, o.golden ? 14 : 9, 45, 160, 1.6, 3.4);
      addShockwave(o.x, o.y, o.golden ? 54 : 36, col, 2.2);
      removeAtFast(orbs, i);
      continue;
    }
    if (o.y > height + 40 || o.x < -50 || o.x > width + 50) {
      removeAtFast(orbs, i);
    }
  }

  // Update showcase vortices
  for (let i = vortices.length - 1; i >= 0; i--) {
    const v = vortices[i];
    v.rot += dt * (v.phase === 'active' ? 3.2 : 1.5);
    v.timer -= dt;
    if (v.phase === 'forming') {
      if (v.timer <= 0) {
        v.phase = 'active';
        v.timer = v.activeDuration;
        addShockwave(v.x, v.y, v.pullRadius * 0.55, '#a855f7', 2);
      }
    } else if (v.phase === 'active') {
      if (v.timer <= 0) {
        v.phase = 'collapse';
        v.timer = 0.35;
        spawnParticles(v.x, v.y, '#c084fc', 12, 35, 150, 1.8, 3.4);
      }
    } else if (v.timer <= 0) {
      removeAtFast(vortices, i);
    }
  }

  // Update showcase lasers (silent, no screen flash)
  for (let i = lasers.length - 1; i >= 0; i--) {
    const l = lasers[i];
    l.timer -= dt;
    if (l.phase === 'telegraph') {
      if (l.timer <= 0) {
        l.phase = 'firing';
        l.timer = l.fireDuration;
      }
    } else if (l.phase === 'firing') {
      if (l.timer <= 0) {
        l.phase = 'fade';
        l.timer = 0.25;
      }
    } else if (l.timer <= 0) {
      removeAtFast(lasers, i);
    }
  }

  // Update showcase hazards
  const splitterDrag = Math.pow(0.15, dt);
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    if (h.type === 'seeker') {
      const dx = player.x - h.x;
      const dy = player.y - h.y;
      const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      h.vx += ((dx / dist) * h.speed - h.vx) * Math.min(1, dt * 1.4);
      h.vy += ((dy / dist) * h.speed - h.vy) * Math.min(1, dt * 1.4);
      h.rot = Math.atan2(h.vy, h.vx) + Math.PI / 2;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
    } else if (h.type === 'splitter') {
      h.rot += dt * 3.0;
      if (h.y < h.targetY) {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
      } else {
        h.vx *= splitterDrag;
        h.vy *= splitterDrag;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
      }
      h.fuse -= dt;
      if (h.fuse <= 0) {
        const hx = h.x;
        const hy = h.y;
        removeAtFast(hazards, i);
        const count = isWide ? 5 : 4;
        const boltSpeed = 148;
        const offsetAng = Math.atan2(player.y - hy, player.x - hx) + 0.35;
        for (let k = 0; k < count; k++) {
          const ang = offsetAng + (k / count) * Math.PI * 2;
          hazards.push({
            type: 'bolt',
            x: hx,
            y: hy,
            vx: Math.cos(ang) * boltSpeed,
            vy: Math.sin(ang) * boltSpeed,
            r: 7,
            rot: ang,
            color: '#e879f9'
          });
        }
        spawnParticles(hx, hy, '#c084fc', 14, 50, 190, 1.8, 3.8);
        addShockwave(hx, hy, 70, '#c084fc', 2.5);
        continue;
      }
    } else if (h.type === 'bolt') {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
    } else {
      h.rot += h.rotSpeed * dt;
      for (let vIdx = 0; vIdx < vortices.length; vIdx++) {
        const v = vortices[vIdx];
        if (v.phase !== 'active') continue;
        const vdx = v.x - h.x;
        const vdy = v.y - h.y;
        const vDistSq = vdx * vdx + vdy * vdy;
        if (vDistSq < v.pullRadius * v.pullRadius && vDistSq > 196) {
          const vdist = Math.sqrt(vDistSq);
          h.vx += (vdx / vdist) * 180 * dt;
          h.vy += (vdy / vdist) * 180 * dt;
        }
      }
      h.x += h.vx * dt;
      h.y += h.vy * dt;
    }

    // Subtle ember trails (pooled particles — zero allocation)
    if (particles.length < MAX_PARTICLES - 60 && Math.random() < 0.14) {
      pushParticle(
        h.x + (Math.random() - 0.5) * h.r * 0.7,
        h.y + (Math.random() - 0.5) * h.r * 0.7,
        -h.vx * 0.12,
        -h.vy * 0.12,
        1.5 + Math.random() * 1.5,
        h.color,
        0.24,
        0.24
      );
    }

    // If a hazard gets too close to demo ship, harmlessly dissolve it into a neat spark
    const pdx = player.x - h.x;
    const pdy = player.y - h.y;
    const safeR = player.radius + h.r + 6;
    if (pdx * pdx + pdy * pdy < safeR * safeR) {
      spawnParticles(h.x, h.y, '#22d3ee', 8, 40, 140, 1.5, 3);
      addShockwave(h.x, h.y, 34, '#22d3ee', 1.8);
      removeAtFast(hazards, i);
      continue;
    }

    if (h.y > height + 80 || h.y < -110 || h.x < -110 || h.x > width + 110) {
      removeAtFast(hazards, i);
    }
  }
}
