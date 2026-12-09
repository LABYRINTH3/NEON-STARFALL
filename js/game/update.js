/* NEON STARFALL | js/game/update.js | Per-frame simulation: update(dt) */

function update(dt) {
  // Always animate backdrop
  const speedMult = state === 'playing'
    ? (overdriveTimer > 0 ? 1.55 : 1 + (wave - 1) * 0.08)
    : (state === 'start' ? 0.68 : 0.35);
  gridOffset = (gridOffset + dt * 55 * speedMult) % 44;

  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    s.y += s.speed * dt * speedMult;
    s.twinkle += dt * 2.6;
    if (s.y > height + 4) {
      s.y = -4;
      s.x = Math.random() * width;
    }
  }

  for (let i = 0; i < nebulae.length; i++) {
    const n = nebulae[i];
    n.x += n.dx * dt;
    n.y += n.dy * dt;
    if (n.x < -n.r * 0.4 || n.x > width + n.r * 0.4) n.dx *= -1;
    if (n.y < -n.r * 0.4 || n.y > height + n.r * 0.4) n.dy *= -1;
  }

  // Decay screen effects
  if (shakeIntensity > 0) shakeIntensity = Math.max(0, shakeIntensity - dt * 36);
  if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);

  // Update particles & shockwaves even on gameover so explosion plays out
  const particleDrag = Math.pow(0.25, dt);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= particleDrag;
    p.vy *= particleDrag;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8.5);
    sw.alpha -= dt * 2.1;
    if (sw.alpha <= 0) shockwaves.splice(i, 1);
  }

  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatTexts.splice(i, 1);
  }

  if (state === 'start') {
    if (typeof updateStartShowcase === 'function') {
      updateStartShowcase(dt);
    } else {
      const t = performance.now() * 0.002;
      player.x = width * 0.5 + Math.sin(t) * 34;
      player.y = height * 0.72 + Math.cos(t * 1.6) * 12;
      player.tilt = Math.cos(t) * 0.2;
      player.trail.push({ x: player.x, y: player.y + 12 });
      if (player.trail.length > 18) player.trail.shift();
    }
    return;
  }

  if (state === 'levelup_closing') {
    levelupResumeTimer -= dt;
    if (levelupResumeTimer <= 0 && typeof finishLevelUpClose === 'function') {
      finishLevelUpClose();
    }
    return;
  }

  if (state !== 'playing') return;

  elapsed += dt;
  orbitAngle += dt * 2.85;
  if (aegisCooldown > 0) aegisCooldown = Math.max(0, aegisCooldown - dt);
  for (let oi = 0; oi < orbitalCooldowns.length; oi++) {
    if (orbitalCooldowns[oi] > 0) orbitalCooldowns[oi] = Math.max(0, orbitalCooldowns[oi] - dt);
  }

  // Passive survival score, XP trickle & nova charge
  score += dt * (12 + wave * 3);
  novaCharge = Math.min(100, novaCharge + dt * 2.8);
  addXp(dt * 3.2);
  if (state !== 'playing') return;

  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) {
      combo = 1;
    }
  }

  if (overdriveTimer > 0) {
    overdriveTimer = Math.max(0, overdriveTimer - dt);
  }

  if (player.invuln > 0) {
    player.invuln = Math.max(0, player.invuln - dt);
  }
  if (pointer.augmentInvuln) {
    pointer.augmentInvulnElapsed += dt;
    if (pointer.awaitingOffset) {
      pointer.augmentIdleTimer += dt;
      if (pointer.augmentIdleTimer >= 0.85) {
        pointer.augmentInvuln = false;
      }
    } else if (pointer.augmentInvulnElapsed >= 2.2) {
      pointer.augmentInvuln = false;
    }
  }

  // Player Movement (Keyboard or Pointer)
  const pad = 22;
  const prevX = player.x;
  const kbX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const kbY = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);

  if (kbX !== 0 || kbY !== 0) {
    const hadAugInvuln = pointer.augmentInvuln;
    pointer.active = false;
    if (typeof clearPointerOffset === 'function') clearPointerOffset();
    if (hadAugInvuln) {
      player.invuln = Math.max(player.invuln, 0.45);
    }
    const len = Math.hypot(kbX, kbY);
    const moveSpeed = (overdriveTimer > 0 ? 520 : 420) * (1 + getAug('thrusters') * 0.12);
    player.vx = (kbX / len) * moveSpeed;
    player.vy = (kbY / len) * moveSpeed;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
  } else if (pointer.active) {
    const moveDx = pointer.x - pointer.prevX;
    const moveDy = pointer.y - pointer.prevY;
    const moveDist = Math.hypot(moveDx, moveDy);
    pointer.prevX = pointer.x;
    pointer.prevY = pointer.y;

    let offDist = Math.hypot(pointer.offsetX, pointer.offsetY);
    let prox = 0;
    if (offDist > 0.5) {
      const safeDt = Math.max(0.001, dt);
      const instVx = moveDx / safeDt;
      const instVy = moveDy / safeDt;
      const velBlend = 1 - Math.exp(-dt * 24);
      pointer.velX += (instVx - pointer.velX) * velBlend;
      pointer.velY += (instVy - pointer.velY) * velBlend;
      const smoothSpeed = Math.hypot(pointer.velX, pointer.velY);
      const baseDist = Math.max(24, pointer.initOffDist || offDist);
      prox = Math.max(0, Math.min(1, 1 - offDist / baseDist));

      if (offDist <= 10) {
        const settle = Math.exp(-22 * dt);
        pointer.offsetX *= settle;
        pointer.offsetY *= settle;
        offDist = Math.hypot(pointer.offsetX, pointer.offsetY);
        if (offDist <= 2) {
          pointer.offsetX = 0;
          pointer.offsetY = 0;
          offDist = 0;
          pointer.pullSpeed = 0;
          pointer.augmentInvuln = false;
        }
      } else if (moveDist > 0.05 || smoothSpeed > 28) {
        pointer.augmentIdleTimer = 0;
        pointer.mergeElapsed += dt;

        const ux = pointer.offsetX / offDist;
        const uy = pointer.offsetY / offDist;
        // Positive velAlong means cursor is moving toward the ship
        const velAlong = pointer.velX * ux + pointer.velY * uy;
        const velPerp = Math.hypot(pointer.velX - velAlong * ux, pointer.velY - velAlong * uy);

        // Proximity-escalating magnetic acceleration:
        // Starts gently (prox ~ 0) for relative dodge feel, then accelerates sharply
        // as ship approaches cursor (and with elapsed merge time) so spinning in circles
        // cannot stall arrival or farm infinite invulnerability.
        const proxAccel = 460 + 3200 * (prox * prox) + 1100 * pointer.mergeElapsed;
        pointer.pullSpeed = Math.min(3200, pointer.pullSpeed + proxAccel * dt);
        const magShrink = pointer.pullSpeed * dt;

        let shrink = magShrink;
        if (velAlong > 0 && velAlong > velPerp * 0.55) {
          // Cursor moving directly toward ship: absorb approach without reversing ship,
          // then let magnetic acceleration finish cleanly when close.
          const towardRatio = 0.55 + 0.32 * prox;
          const approachShrink = velAlong * towardRatio * dt;
          const maxSafe = (velAlong * 0.88 + velPerp * 0.55) * dt;
          shrink = prox > 0.72
            ? Math.max(approachShrink, magShrink)
            : Math.min(maxSafe, Math.max(approachShrink, magShrink));
        }

        shrink = Math.min(offDist, Math.max(0, shrink));
        const nextOffDist = offDist - shrink;
        const nextScale = nextOffDist / offDist;
        pointer.offsetX *= nextScale;
        pointer.offsetY *= nextScale;
        offDist = nextOffDist;
        if (offDist <= 4) {
          pointer.offsetX = 0;
          pointer.offsetY = 0;
          offDist = 0;
          pointer.pullSpeed = 0;
          pointer.augmentInvuln = false;
        }
      } else if (pointer.augmentInvuln) {
        // Mouse stopped mid-merge: hold ship still (zero drift) but expire AFK invuln cleanly
        pointer.pullSpeed *= Math.exp(-10 * dt);
        pointer.augmentIdleTimer += dt;
        if (pointer.augmentIdleTimer >= 0.35) {
          pointer.augmentInvuln = false;
        }
      }
    } else {
      if (pointer.offsetX !== 0 || pointer.offsetY !== 0) {
        pointer.offsetX = 0;
        pointer.offsetY = 0;
      }
      pointer.pullSpeed = 0;
      if (pointer.augmentInvuln) {
        pointer.augmentInvuln = false;
      }
    }

    const rawTargetX = pointer.x + pointer.offsetX;
    const rawTargetY = pointer.y + pointer.offsetY;
    const targetX = Math.max(pad, Math.min(width - pad, rawTargetX));
    const targetY = Math.max(pad, Math.min(height - pad, rawTargetY));

    // Clamp offset at screen bounds so dodging against edges never creates deadzone
    if (pointer.offsetX !== 0 || pointer.offsetY !== 0) {
      pointer.offsetX = targetX - pointer.x;
      pointer.offsetY = targetY - pointer.y;
      if (Math.hypot(pointer.offsetX, pointer.offsetY) <= 4) {
        pointer.offsetX = 0;
        pointer.offsetY = 0;
        pointer.pullSpeed = 0;
        pointer.augmentInvuln = false;
      }
    }

    // Increase follow stiffness as ship nears cursor so fast spinning cannot keep ship lagging behind
    const lerpRate = (offDist > 0.5 || pointer.augmentInvuln) ? (15 + 30 * prox * prox) : 15;
    const lerp = 1 - Math.exp(-lerpRate * dt);
    player.x += (targetX - player.x) * lerp;
    player.y += (targetY - player.y) * lerp;
    player.vx = (player.x - prevX) / Math.max(0.001, dt);
  } else {
    player.vx *= Math.pow(0.05, dt);
    player.vy *= Math.pow(0.05, dt);
  }

  player.x = Math.max(pad, Math.min(width - pad, player.x));
  player.y = Math.max(pad, Math.min(height - pad, player.y));

  const targetTilt = Math.max(-0.45, Math.min(0.45, player.vx * 0.0011));
  player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 12);

  // Trail
  player.trail.push({ x: player.x, y: player.y + 10 });
  if (player.trail.length > 22) player.trail.shift();

  // Spawning (scaled proportionally to viewport size; Normal +15%, Hardcore +30%)
  const isHard = difficulty === 'hard';
  const areaScale = getViewportHazardScale();
  const maxActiveHazards = Math.max(7, Math.round((isHard ? 28 : 25) * areaScale));

  orbSpawnTimer -= dt;
  if (orbSpawnTimer <= 0) {
    spawnOrb();
    orbSpawnTimer = Math.max(0.42, 1.05 - wave * 0.04);
  }

  hazardSpawnTimer -= dt;
  if (hazardSpawnTimer <= 0) {
    if (hazards.length < maxActiveHazards) {
      spawnHazard();
      // Gradually spawn extra simultaneous hazards at higher levels (scaled to screen size)
      const extraChance = wave >= 4
        ? Math.min(isHard ? 0.55 : 0.42, (wave - 3) * (isHard ? 0.12 : 0.095)) * areaScale
        : 0;
      if (extraChance > 0 && hazards.length < maxActiveHazards && Math.random() < extraChance) {
        spawnHazard();
      }
    }
    const minInterval = isHard ? 0.34 : 0.52;
    const baseInterval = isHard ? 1.02 : 1.48;
    const rawInterval = Math.max(minInterval, baseInterval - (wave - 1) * (isHard ? 0.09 : 0.095));
    hazardSpawnTimer = rawInterval / areaScale;
  }

  powerupSpawnTimer -= dt;
  if (powerupSpawnTimer <= 0) {
    spawnPowerup();
    const puScale = Math.max(0.55, 1 - getAug('overdrive_ext') * 0.15);
    powerupSpawnTimer = (12 + Math.random() * 6) * puScale;
  }

  // Lv 3+: Plasma Laser Sweepers (Lv 6+: Cross-Beam Combo on wider screens)
  if (wave >= 3) {
    laserSpawnTimer -= dt;
    if (laserSpawnTimer <= 0) {
      spawnLaser();
      if ((wave >= 6 || (isHard && wave >= 5)) && (areaScale >= 0.65 || Math.random() < areaScale)) {
        setTimeout(() => {
          if (state === 'playing') spawnLaser();
        }, isHard ? 380 : 420);
      }
      const baseLaser = isHard ? 7.3 : 10.8;
      const minLaser = isHard ? 3.6 : 4.2;
      const rawLaser = Math.max(minLaser, baseLaser - (wave - 3) * (isHard ? 0.62 : 0.65));
      laserSpawnTimer = rawLaser / Math.sqrt(areaScale);
    }
  }

  // Lv 5+: Gravity Vortices (capped to 1 on narrow mobile screens)
  if (wave >= 5) {
    vortexSpawnTimer -= dt;
    if (vortexSpawnTimer <= 0) {
      const maxVortices = width < 600 ? 1 : 2;
      if (vortices.length < maxVortices) spawnVortex();
      const baseVortex = isHard ? 13.8 : 19.0;
      const minVortex = isHard ? 9.5 : 10.8;
      const rawVortex = Math.max(minVortex, baseVortex - (wave - 5) * (isHard ? 0.75 : 0.8));
      vortexSpawnTimer = rawVortex / Math.sqrt(areaScale);
    }
  }

  // Update Orbs
  const magMult = 1 + getAug('magnet') * 0.25;
  const magnetRange = (overdriveTimer > 0 ? 210 : 104) * magMult;
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i];
    o.rot += o.rotSpeed * dt;

    const dx = player.x - o.x;
    const dy = player.y - o.y;
    const dist = Math.hypot(dx, dy);

    if (dist < magnetRange && dist > 1) {
      const pull = (overdriveTimer > 0 ? 560 : 300) * magMult * (1 - dist / magnetRange);
      o.vx += (dx / dist) * pull * dt * 4;
      o.vy += (dy / dist) * pull * dt * 4;
    }

    o.x += o.vx * dt;
    o.y += o.vy * dt;

    // Collect
    if (dist < player.radius + o.r + 7) {
      const scoreMult = 1 + getAug('combo_master') * 0.2;
      const pts = Math.round((o.golden ? 150 : 50) * combo * scoreMult);
      score += pts;
      combo = Math.min(15, combo + 1);
      comboTimer = 4.0 + getAug('combo_master') * 1.0;
      novaCharge = Math.min(100, novaCharge + (o.golden ? 22 : 11));

      sfxCollect(combo, o.golden);
      const col = o.golden ? '#fbbf24' : '#22d3ee';
      spawnParticles(o.x, o.y, col, o.golden ? 18 : 11, 50, 190, 1.8, 3.8);
      addShockwave(o.x, o.y, o.golden ? 65 : 42, col, 2.5);
      addFloatText(o.x, o.y - 10, `+${pts}`, col, o.golden ? 17 : 14);
      orbs.splice(i, 1);
      addXp(o.golden ? 38 : 18);
      if (state !== 'playing') return;
      continue;
    }

    if (o.y > height + 40 || o.x < -50 || o.x > width + 50) {
      orbs.splice(i, 1);
    }
  }

  // Update Powerups
  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    p.rot += dt * 2.2;
    p.y += p.vy * dt;

    const dist = Math.hypot(player.x - p.x, player.y - p.y);
    if (dist < player.radius + p.r + 6) {
      sfxPowerup();
      if (p.kind === 'shield') {
        shields = Math.min(maxShields, shields + 1);
        addFloatText(p.x, p.y - 14, 'SHIELD +1', '#34d399', 16);
        spawnParticles(p.x, p.y, '#34d399', 20, 60, 220, 2, 4.5);
        addShockwave(p.x, p.y, 90, '#34d399', 3);
      } else {
        overdriveTimer = 6.0 + getAug('overdrive_ext') * 1.5;
        novaCharge = Math.min(100, novaCharge + 30);
        addFloatText(p.x, p.y - 14, 'MAGNET OVERDRIVE!', '#fbbf24', 16);
        spawnParticles(p.x, p.y, '#fbbf24', 22, 60, 240, 2, 4.5);
        addShockwave(p.x, p.y, 110, '#fbbf24', 3.5);
      }
      powerups.splice(i, 1);
      continue;
    }

    if (p.y > height + 40) powerups.splice(i, 1);
  }

  // Update Gravity Vortices
  for (let i = vortices.length - 1; i >= 0; i--) {
    const v = vortices[i];
    v.rot += dt * (v.phase === 'active' ? 4.2 : 1.8);
    v.timer -= dt;
    if (v.phase === 'forming') {
      if (v.timer <= 0) {
        v.phase = 'active';
        v.timer = v.activeDuration;
        addShockwave(v.x, v.y, v.pullRadius * 0.6, '#a855f7', 2.5);
      }
    } else if (v.phase === 'active') {
      // Pull player toward singularity
      const dx = v.x - player.x;
      const dy = v.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < v.pullRadius && dist > 1) {
        const pullFactor = Math.pow(1 - dist / v.pullRadius, 1.3);
        player.x += (dx / dist) * v.strength * pullFactor * dt;
        player.y += (dy / dist) * v.strength * pullFactor * dt;
      }
      if (dist < v.coreRadius + player.radius * 0.7) {
        damagePlayer('SINGULARITY!');
        if (state !== 'playing') return;
      }
      if (v.timer <= 0) {
        v.phase = 'collapse';
        v.timer = 0.35;
        spawnParticles(v.x, v.y, '#c084fc', 16, 40, 180, 2, 4);
      }
    } else {
      if (v.timer <= 0) vortices.splice(i, 1);
    }
  }

  // Update Plasma Laser Sweepers
  for (let i = lasers.length - 1; i >= 0; i--) {
    const l = lasers[i];
    l.timer -= dt;
    if (l.phase === 'telegraph') {
      if (l.timer <= 0) {
        l.phase = 'firing';
        l.timer = l.fireDuration;
        sfxLaserFire();
        shakeIntensity = Math.max(shakeIntensity, 8);
        flashColor = '#f43f5e';
        flashAlpha = Math.max(flashAlpha, 0.14);
      }
    } else if (l.phase === 'firing') {
      const d = distToSegment(player.x, player.y, l.x1, l.y1, l.x2, l.y2);
      if (d < l.width * 0.45 + player.radius * 0.75) {
        damagePlayer('LASER HIT!');
        if (state !== 'playing') return;
      }
      if (l.timer <= 0) {
        l.phase = 'fade';
        l.timer = 0.22;
      }
    } else {
      if (l.timer <= 0) lasers.splice(i, 1);
    }
  }

  // Update Hazards (precompute per-frame constants outside loop)
  const hazardTimeScale = overdriveTimer > 0 ? 0.68 : 1.0;
  const splitterDrag = Math.pow(0.15, dt);
  const chronoLv = getAug('chrono_field');
  const cRadSq = chronoLv > 0 ? Math.pow(100 + chronoLv * 15, 2) : 0;
  const chronoSlowMult = chronoLv === 1 ? 0.88 : (chronoLv === 2 ? 0.80 : 0.74);

  const orbCount = getAug('orbital');
  let orbX0 = 0, orbY0 = 0, orbX1 = 0, orbY1 = 0;
  if (orbCount > 0) {
    const orbitR = 46;
    orbX0 = player.x + Math.cos(orbitAngle) * orbitR;
    orbY0 = player.y + Math.sin(orbitAngle) * orbitR;
    if (orbCount > 1) {
      const oa1 = orbitAngle + Math.PI;
      orbX1 = player.x + Math.cos(oa1) * orbitR;
      orbY1 = player.y + Math.sin(oa1) * orbitR;
    }
  }

  for (let i = hazards.length - 1; i >= 0; i--) {
    if (i >= hazards.length) {
      i = hazards.length - 1;
      if (i < 0) break;
    }
    const h = hazards[i];
    if (!h) continue;
    if (h.type === 'seeker') {
      const dx = player.x - h.x;
      const dy = player.y - h.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const desiredVx = (dx / dist) * h.speed;
      const desiredVy = (dy / dist) * h.speed;
      const seekerTurn = isHard ? 2.0 : 1.8;
      h.vx += (desiredVx - h.vx) * Math.min(1, dt * seekerTurn);
      h.vy += (desiredVy - h.vy) * Math.min(1, dt * seekerTurn);
      h.rot = Math.atan2(h.vy, h.vx) + Math.PI / 2;
    } else if (h.type === 'splitter') {
      h.rot += dt * 3.5;
      if (h.y < h.targetY) {
        h.x += h.vx * dt * hazardTimeScale;
        h.y += h.vy * dt * hazardTimeScale;
      } else {
        h.vx *= splitterDrag;
        h.vy *= splitterDrag;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
      }
      h.fuse -= dt * hazardTimeScale;
      if (h.fuse <= 0) {
        // Detonate into radial plasma bullets (reduced count on narrow screens)
        sfxSplit();
        const isSmallScreen = width < 560;
        const count = isSmallScreen
          ? (isHard ? 6 : 4)
          : (isHard ? 7 : 5);
        const boltSpeed = ((isHard ? 202 : 152) + wave * (isHard ? 10 : 8.5)) * getDesktopSpeedScale();
        const offsetAng = Math.atan2(player.y - h.y, player.x - h.x);
        for (let k = 0; k < count; k++) {
          const ang = offsetAng + (k / count) * Math.PI * 2;
          hazards.push({
            type: 'bolt',
            x: h.x,
            y: h.y,
            vx: Math.cos(ang) * boltSpeed,
            vy: Math.sin(ang) * boltSpeed,
            r: 7,
            rot: ang,
            color: '#e879f9'
          });
        }
        spawnParticles(h.x, h.y, '#c084fc', 18, 60, 220, 2, 4.5);
        addShockwave(h.x, h.y, 78, '#c084fc', 3);
        hazards.splice(i, 1);
        continue;
      }
    } else if (h.type === 'bolt') {
      h.x += h.vx * dt * hazardTimeScale;
      h.y += h.vy * dt * hazardTimeScale;
    } else {
      h.rot += h.rotSpeed * dt * hazardTimeScale;
      // Curve meteors slightly near active gravity vortices
      for (let vIdx = 0; vIdx < vortices.length; vIdx++) {
        const v = vortices[vIdx];
        if (v.phase !== 'active') continue;
        const vdx = v.x - h.x;
        const vdy = v.y - h.y;
        const vdist = Math.hypot(vdx, vdy);
        if (vdist < v.pullRadius && vdist > 12) {
          h.vx += (vdx / vdist) * 240 * dt;
          h.vy += (vdy / vdist) * 240 * dt;
        }
      }
    }

    // Chrono Field augment (squared distance check — zero sqrt)
    let localTimeScale = hazardTimeScale;
    if (chronoLv > 0) {
      const cdx = h.x - player.x;
      const cdy = h.y - player.y;
      if (cdx * cdx + cdy * cdy < cRadSq) {
        localTimeScale *= chronoSlowMult;
      }
    }

    if (h.type !== 'splitter' && h.type !== 'bolt') {
      h.x += h.vx * dt * localTimeScale;
      h.y += h.vy * dt * localTimeScale;
    } else if (h.type === 'bolt' && localTimeScale !== hazardTimeScale) {
      const diffScale = hazardTimeScale - localTimeScale;
      h.x -= h.vx * dt * diffScale;
      h.y -= h.vy * dt * diffScale;
    }

    // Orbital Sentinel augment (precomputed satellite coords + squared distance)
    if (orbCount > 0 && (h.type === 'meteor' || h.type === 'bolt')) {
      let intercepted = false;
      const hitR = h.r + 9;
      const hitRSq = hitR * hitR;
      for (let oi = 0; oi < orbCount; oi++) {
        if (orbitalCooldowns[oi] > 0) continue;
        const ox = oi === 0 ? orbX0 : orbX1;
        const oy = oi === 0 ? orbY0 : orbY1;
        const odx = h.x - ox;
        const ody = h.y - oy;
        if (odx * odx + ody * ody < hitRSq) {
          orbitalCooldowns[oi] = 3.2;
          spawnParticles(h.x, h.y, '#34d399', 12, 50, 180, 2, 4);
          addShockwave(h.x, h.y, 44, '#34d399', 2);
          sfxClick();
          score += 25 * combo;
          hazards.splice(i, 1);
          intercepted = true;
          break;
        }
      }
      if (intercepted) continue;
    }

    // Subtle ember trail (skip when particles are near cap)
    if (particles.length < MAX_PARTICLES - 20 && Math.random() < 0.22) {
      particles.push({
        x: h.x + (Math.random() - 0.5) * h.r * 0.8,
        y: h.y + (Math.random() - 0.5) * h.r * 0.8,
        vx: -h.vx * 0.15,
        vy: -h.vy * 0.15,
        size: 1.6 + Math.random() * 1.8,
        color: h.color,
        life: 0.28,
        maxLife: 0.28
      });
    }

    // Collision with Player (squared distance check)
    const pdx = player.x - h.x;
    const pdy = player.y - h.y;
    const colR = player.radius + h.r * 0.82;
    if (pdx * pdx + pdy * pdy < colR * colR) {
      if (typeof isPlayerInvulnerable === 'function' ? !isPlayerInvulnerable() : player.invuln <= 0) {
        hazards.splice(i, 1);
        damagePlayer('SHIELD HIT!');
        if (state !== 'playing') return;
        // Aegis Pulse inside damagePlayer() may splice additional hazards; clamp loop index safely
        i = Math.min(i, hazards.length);
      }
      continue;
    }

    if (h.y > height + 80 || h.y < -120 || h.x < -120 || h.x > width + 120) {
      hazards.splice(i, 1);
    }
  }

  updateHUD();
}
