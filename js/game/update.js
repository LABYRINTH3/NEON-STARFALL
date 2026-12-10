/* NEON STARFALL | js/game/update.js | Per-frame simulation: update(dt) */

const activeSeekersScratch = [];

function pushHazardTrail(h, maxLen = 20) {
  let tr = h.trail;
  if (!tr) {
    tr = [];
    h.trail = tr;
    h.trailHead = 0;
  }
  if (tr.length < maxLen) {
    tr.push({ x: h.x, y: h.y });
    h.trailHead = 0;
  } else {
    const head = (h.trailHead || 0) % maxLen;
    const pt = tr[head];
    pt.x = h.x;
    pt.y = h.y;
    h.trailHead = head + 1 === maxLen ? 0 : head + 1;
  }
}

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
    if (p.life <= 0) removeParticleAt(i);
  }

  const swLerp = Math.min(1, dt * 8.5);
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.r += (sw.maxR - sw.r) * swLerp;
    sw.alpha -= dt * 2.1;
    if (sw.alpha <= 0) removeShockwaveAt(i);
  }

  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) removeFloatTextAt(i);
  }

  if (state === 'start') {
    if (typeof updateStartShowcase === 'function') {
      updateStartShowcase(dt);
    } else {
      const t = (frameNowMs || performance.now()) * 0.002;
      player.x = width * 0.5 + Math.sin(t) * 34;
      player.y = height * 0.72 + Math.cos(t * 1.6) * 12;
      player.tilt = Math.cos(t) * 0.2;
      pushPlayerTrail(player.x, player.y + 12, 18);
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
    if (!pointer.active) {
      // User hasn't moved mouse / touched screen yet -> expire AFK invuln cleanly
      pointer.augmentIdleTimer += dt;
      if (pointer.augmentIdleTimer >= 0.85) {
        pointer.augmentInvuln = false;
      }
    } else if (pointer.augmentInvulnElapsed >= 2.0) {
      // Hard safety cap against extreme exploit attempts
      pointer.augmentInvuln = false;
      pointer.softCatchupActive = false;
    }
  }

  // Player Movement (Keyboard or Pointer)
  const pad = 22;
  const prevX = player.x;
  const prevY = player.y;
  const kbX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const kbY = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);

  if (kbX !== 0 || kbY !== 0) {
    const hadAugInvuln = pointer.augmentInvuln;
    pointer.active = false;
    if (typeof clearPointerOffset === 'function') clearPointerOffset();
    if (hadAugInvuln) {
      player.invuln = Math.max(player.invuln, 0.45);
    }
    const len = Math.sqrt(kbX * kbX + kbY * kbY);
    const moveSpeed = (overdriveTimer > 0 ? 520 : 420) * (1 + getAug('thrusters') * 0.12);
    player.vx = (kbX / len) * moveSpeed;
    player.vy = (kbY / len) * moveSpeed;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
  } else if (pointer.active) {
    const targetX = Math.max(pad, Math.min(width - pad, pointer.x));
    const targetY = Math.max(pad, Math.min(height - pad, pointer.y));
    const dx = targetX - player.x;
    const dy = targetY - player.y;

    if (pointer.softCatchupActive) {
      const dist = Math.sqrt(dx * dx + dy * dy);
      pointer.softCatchupElapsed += dt;
      const dur = Math.max(0.4, pointer.softCatchupDuration || 0.72);
      const u = Math.min(1, pointer.softCatchupElapsed / dur);
      const baseDist = Math.max(24, pointer.initCatchupDist || dist);
      const prox = Math.max(0, Math.min(1, 1 - dist / baseDist));

      // Smoothly ramp from normal flight speed (~480px/s) up as time & proximity grow,
      // accelerating noticeably near the cursor so circling cannot stall arrival
      const baseFlight = (overdriveTimer > 0 ? 560 : 480) * (1 + getAug('thrusters') * 0.08);
      const maxSpeed = baseFlight + 1250 * (u * u) + 950 * (prox * prox);
      const lerpRate = 15 + 22 * (prox * prox);
      const lerp = 1 - Math.exp(-lerpRate * dt);

      let stepX = dx * lerp;
      let stepY = dy * lerp;
      const stepDistSq = stepX * stepX + stepY * stepY;
      const maxStep = maxSpeed * dt;
      if (stepDistSq > maxStep * maxStep && stepDistSq > 0) {
        const s = maxStep / Math.sqrt(stepDistSq);
        stepX *= s;
        stepY *= s;
      }

      player.x += stepX;
      player.y += stepY;

      if (pointer.softCatchupElapsed >= dur) {
        pointer.softCatchupActive = false;
      }
    } else {
      // Standard responsive pointer follow; if post-augment invuln is still pending (e.g. fast circling),
      // escalate tracking stiffness aggressively so ship locks straight onto the cursor
      let lerpRate = 15;
      if (pointer.augmentInvuln) {
        const extra = Math.max(0, pointer.augmentInvulnElapsed - (pointer.softCatchupDuration || 0.72));
        lerpRate = 15 + 35 + extra * 140;
      }
      const lerp = 1 - Math.exp(-lerpRate * dt);
      player.x += dx * lerp;
      player.y += dy * lerp;
    }

    const safeDt = Math.max(0.001, dt);
    player.vx = (player.x - prevX) / safeDt;
    player.vy = (player.y - prevY) / safeDt;

    // Arrival check: once ship reaches cursor, end soft catch-up & post-augment invulnerability immediately
    if (pointer.softCatchupActive || pointer.augmentInvuln) {
      const rdx = targetX - player.x;
      const rdy = targetY - player.y;
      const arriveDist = typeof POINTER_ARRIVAL_DIST === 'number' ? POINTER_ARRIVAL_DIST : 20;
      if (rdx * rdx + rdy * rdy <= arriveDist * arriveDist) {
        pointer.softCatchupActive = false;
        pointer.augmentInvuln = false;
        pointer.initCatchupDist = 0;
      }
    }
  } else {
    player.vx *= Math.pow(0.05, dt);
    player.vy *= Math.pow(0.05, dt);
  }

  player.x = Math.max(pad, Math.min(width - pad, player.x));
  player.y = Math.max(pad, Math.min(height - pad, player.y));

  const targetTilt = Math.max(-0.45, Math.min(0.45, player.vx * 0.0011));
  player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 12);

  // Trail (recycles point objects to avoid per-frame allocations)
  pushPlayerTrail(player.x, player.y + 10, 22);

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
      const extraChance = wave >= 6
        ? Math.min(isHard ? 0.55 : 0.42, (wave - 5) * (isHard ? 0.12 : 0.095)) * areaScale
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
    // Lv 30~40: linearly reduce power-up spawn rate by -2% per level (100% at Lv29 -> 78% at Lv40+)
    const latePowerupRate = wave >= 30
      ? 1 - Math.min(11, wave - 29) * 0.02
      : 1;
    powerupSpawnTimer = ((12 + Math.random() * 6) * puScale) / latePowerupRate;
  }

  // Lv 4+: Plasma Laser Sweepers (Lv 10+ Normal / Lv 8+ Hardcore: Cross-Beam Combo synced to frame dt)
  if (pendingCrossLaserTimer > 0) {
    pendingCrossLaserTimer -= dt;
    if (pendingCrossLaserTimer <= 0) {
      pendingCrossLaserTimer = 0;
      spawnLaser();
    }
  }
  if (wave >= 4) {
    laserSpawnTimer -= dt;
    if (laserSpawnTimer <= 0) {
      spawnLaser();
      if ((wave >= 10 || (isHard && wave >= 8)) && (areaScale >= 0.65 || Math.random() < areaScale)) {
        pendingCrossLaserTimer = isHard ? 0.38 : 0.42;
      }
      const baseLaser = isHard ? 7.3 : 10.8;
      const minLaser = isHard ? 3.6 : 4.2;
      const rawLaser = Math.max(minLaser, baseLaser - (wave - 4) * (isHard ? 0.62 : 0.65));
      laserSpawnTimer = rawLaser / Math.sqrt(areaScale);
    }
  }

  // Lv 8+: Gravity Vortices (capped to 1 on narrow mobile screens)
  if (wave >= 8) {
    vortexSpawnTimer -= dt;
    if (vortexSpawnTimer <= 0) {
      const maxVortices = width < 600 ? 1 : 2;
      if (vortices.length < maxVortices) spawnVortex();
      const baseVortex = isHard ? 13.8 : 19.0;
      const minVortex = isHard ? 9.5 : 10.8;
      const rawVortex = Math.max(minVortex, baseVortex - (wave - 8) * (isHard ? 0.75 : 0.8));
      vortexSpawnTimer = rawVortex / Math.sqrt(areaScale);
    }
  }

  // Update Orbs (squared distance fast-path + velocity-steering magnet + O(1) removal)
  const magMult = 1 + getAug('magnet') * 0.25;
  const magnetRange = (overdriveTimer > 0 ? 210 : 104) * magMult;
  const magnetRangeSq = magnetRange * magnetRange;
  const magBaseSpeed = (overdriveTimer > 0 ? 640 : 420) * magMult;
  const magSteer = 1 - Math.exp(-dt * (overdriveTimer > 0 ? 14 : 9.5) * magMult);
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i];
    o.rot += o.rotSpeed * dt;

    const dx = player.x - o.x;
    const dy = player.y - o.y;
    const distSq = dx * dx + dy * dy;

    if (distSq < magnetRangeSq && distSq > 1) {
      const dist = Math.sqrt(distSq);
      const pullSpeed = magBaseSpeed * (0.45 + 0.55 * (1 - dist / magnetRange));
      const desiredVx = (dx / dist) * pullSpeed;
      const desiredVy = (dy / dist) * pullSpeed;
      o.vx += (desiredVx - o.vx) * magSteer;
      o.vy += (desiredVy - o.vy) * magSteer;
    }

    o.x += o.vx * dt;
    o.y += o.vy * dt;

    // Collect (squared distance check)
    const cdx = player.x - o.x;
    const cdy = player.y - o.y;
    const collectR = player.radius + o.r + 7;
    if (cdx * cdx + cdy * cdy < collectR * collectR) {
      const scoreMult = 1 + getAug('combo_master') * 0.2;
      const pts = Math.round((o.golden ? 150 : 50) * combo * scoreMult);
      score += pts;
      combo = Math.min(15, combo + 1);
      comboTimer = 4.0 + getAug('combo_master') * 1.0;
      novaCharge = Math.min(100, novaCharge + (o.golden ? 22 : 11));

      sfxCollect(combo, o.golden);
      const col = o.golden ? '#fde047' : '#22d3ee';
      spawnParticles(o.x, o.y, col, o.golden ? 18 : 11, 50, 190, 1.8, 3.8);
      addShockwave(o.x, o.y, o.golden ? 65 : 42, col, 2.5);
      addFloatText(o.x, o.y - 10, `+${pts}`, col, o.golden ? 17 : 14);
      removeAtFast(orbs, i);
      addXp(o.golden ? 38 : 18);
      if (state !== 'playing') return;
      continue;
    }

    if (o.y > height + 40 || o.x < -50 || o.x > width + 50) {
      removeAtFast(orbs, i);
    }
  }

  // Update Powerups
  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    p.rot += dt * 2.2;
    p.y += p.vy * dt;

    const pdx = player.x - p.x;
    const pdy = player.y - p.y;
    const pickR = player.radius + p.r + 6;
    if (pdx * pdx + pdy * pdy < pickR * pickR) {
      sfxPowerup();
      if (p.kind === 'shield') {
        shields = Math.min(maxShields, shields + 1);
        addFloatText(p.x, p.y - 14, 'SHIELD +1', '#34d399', 16);
        spawnParticles(p.x, p.y, '#34d399', 20, 60, 220, 2, 4.5);
        addShockwave(p.x, p.y, 90, '#34d399', 3);
      } else {
        overdriveTimer = 6.0 + getAug('overdrive_ext') * 1.5;
        novaCharge = Math.min(100, novaCharge + 30);
        addFloatText(p.x, p.y - 14, 'MAGNET OVERDRIVE!', '#fde047', 16);
        spawnParticles(p.x, p.y, '#fde047', 22, 60, 240, 2, 4.5);
        addShockwave(p.x, p.y, 110, '#fde047', 3.5);
      }
      removeAtFast(powerups, i);
      continue;
    }

    if (p.y > height + 40) removeAtFast(powerups, i);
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
      // Pull player toward singularity (squared distance check skips sqrt when far)
      const dx = v.x - player.x;
      const dy = v.y - player.y;
      const distSq = dx * dx + dy * dy;
      const pullRSq = v.pullRadius * v.pullRadius;
      if (distSq < pullRSq && distSq > 1) {
        const dist = Math.sqrt(distSq);
        const pullFactor = Math.pow(1 - dist / v.pullRadius, 1.3);
        player.x += (dx / dist) * v.strength * pullFactor * dt;
        player.y += (dy / dist) * v.strength * pullFactor * dt;
        if (dist < v.coreRadius + player.radius * 0.7) {
          damagePlayer('SINGULARITY!');
          if (state !== 'playing') return;
        }
      }
      if (v.timer <= 0) {
        v.phase = 'collapse';
        v.timer = 0.35;
        spawnParticles(v.x, v.y, '#c084fc', 16, 40, 180, 2, 4);
      }
    } else {
      if (v.timer <= 0) removeAtFast(vortices, i);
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
      if (l.timer <= 0) removeAtFast(lasers, i);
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

  // Collect active pursuing seekers once per frame so separation is O(S^2) instead of O(S*H)
  activeSeekersScratch.length = 0;
  for (let si = 0; si < hazards.length; si++) {
    const sh = hazards[si];
    if (sh && sh.type === 'seeker' && !sh.exiting) {
      activeSeekersScratch.push(sh);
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
      if (h.life !== undefined && !h.exiting) {
        h.life -= dt * hazardTimeScale;
        if (h.life <= 0) {
          h.exiting = true;
          h.exitTimer = 0;
          const curSpd = Math.sqrt(h.vx * h.vx + h.vy * h.vy);
          let dirX, dirY;
          if (curSpd > 20) {
            dirX = h.vx / curSpd;
            dirY = h.vy / curSpd;
          } else {
            const outX = h.x - width * 0.5;
            const outY = h.y - height * 0.5;
            const outLen = Math.max(1, Math.sqrt(outX * outX + outY * outY));
            dirX = outX / outLen;
            dirY = outY / outLen;
          }
          // Peel smoothly away from the player's side so break-off looks natural
          const cross = dirX * (player.y - h.y) - dirY * (player.x - h.x);
          const peelAng = (cross >= 0 ? -1 : 1) * (0.22 + Math.random() * 0.18);
          const cosP = Math.cos(peelAng);
          const sinP = Math.sin(peelAng);
          const exitSpeed = h.speed * 1.42;
          h.exitVx = (dirX * cosP - dirY * sinP) * exitSpeed;
          h.exitVy = (dirX * sinP + dirY * cosP) * exitSpeed;
        }
      }

      if (h.exiting) {
        h.exitTimer = (h.exitTimer || 0) + dt;
        const exitSteer = Math.min(1, dt * 3.4);
        h.vx += (h.exitVx - h.vx) * exitSteer;
        h.vy += (h.exitVy - h.vy) * exitSteer;
        if (h.exitTimer > 3.8) {
          // Safety outward acceleration so exiting seekers never linger on wide screens
          const outX = h.x - width * 0.5;
          const outY = h.y - height * 0.5;
          const outLen = Math.max(1, Math.sqrt(outX * outX + outY * outY));
          h.vx += (outX / outLen) * 340 * dt;
          h.vy += (outY / outLen) * 340 * dt;
        }
      } else {
        // Individualized pursuit: mild predictive lead + flank angle + subtle S-weave (tapers near player)
        const lead = h.leadTime || 0;
        const pvx = Math.max(-520, Math.min(520, player.vx || 0));
        const pvy = Math.max(-520, Math.min(520, player.vy || 0));
        const aimX = player.x + pvx * lead;
        const aimY = player.y + pvy * lead;
        const dx = aimX - h.x;
        const dy = aimY - h.y;
        const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        const farFactor = Math.max(0, Math.min(1, (dist - 85) / 150));

        h.weavePhase = (h.weavePhase || 0) + dt * (h.weaveFreq || 3.0) * hazardTimeScale;
        const angleOffset =
          ((h.flankAngle || 0) + Math.sin(h.weavePhase) * (h.weaveAmp || 0)) * farFactor;

        const baseAng = Math.atan2(dy, dx) + angleOffset;
        const desiredVx = Math.cos(baseAng) * h.speed;
        const desiredVy = Math.sin(baseAng) * h.speed;
        const seekerTurn = h.turnRate || (isHard ? 2.0 : 1.8);
        h.vx += (desiredVx - h.vx) * Math.min(1, dt * seekerTurn);
        h.vy += (desiredVy - h.vy) * Math.min(1, dt * seekerTurn);

        // Gentle repulsion between nearby seekers (O(S^2) over active seekers only)
        for (let j = 0; j < activeSeekersScratch.length; j++) {
          const other = activeSeekersScratch[j];
          if (other === h) continue;
          const sx = h.x - other.x;
          const sy = h.y - other.y;
          const sDistSq = sx * sx + sy * sy;
          if (sDistSq > 1 && sDistSq < 2304) {
            const sDist = Math.sqrt(sDistSq);
            const push = ((48 - sDist) / 48) * 150 * dt;
            h.vx += (sx / sDist) * push;
            h.vy += (sy / sDist) * push;
          }
        }
      }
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
        const hx = h.x;
        const hy = h.y;
        removeAtFast(hazards, i);
        sfxSplit();
        const isSmallScreen = width < 560;
        const count = isSmallScreen
          ? (isHard ? 6 : 4)
          : (isHard ? 7 : 5);
        const boltSpeed = ((isHard ? 202 : 152) + wave * (isHard ? 10 : 8.5)) * getDesktopSpeedScale();
        const offsetAng = Math.atan2(player.y - hy, player.x - hx);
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
        spawnParticles(hx, hy, '#c084fc', 18, 60, 220, 2, 4.5);
        addShockwave(hx, hy, 78, '#c084fc', 3);
        continue;
      }
    } else if (h.type === 'bolt') {
      h.x += h.vx * dt * hazardTimeScale;
      h.y += h.vy * dt * hazardTimeScale;
    } else if (h.type === 'slingshot') {
      // High-speed orbital slingshot missile: curves under player gravity, loops ~1 wide lap, then flings away
      let localScale = hazardTimeScale;
      if (chronoLv > 0) {
        const cdx = h.x - player.x;
        const cdy = h.y - player.y;
        if (cdx * cdx + cdy * cdy < cRadSq) {
          localScale *= chronoSlowMult;
        }
      }
      const effDt = dt * localScale;
      h.totalTime = (h.totalTime || 0) + effDt;

      const relX = h.x - player.x;
      const relY = h.y - player.y;
      const distSq = relX * relX + relY * relY;
      const dist = Math.max(1, Math.sqrt(distSq));
      const radX = relX / dist;
      const radY = relY / dist;
      const inX = -radX;
      const inY = -radY;

      const curAng = Math.atan2(relY, relX);
      let dAng = curAng - h.lastOrbitAngle;
      if (dAng > Math.PI) dAng -= Math.PI * 2;
      else if (dAng < -Math.PI) dAng += Math.PI * 2;
      h.lastOrbitAngle = curAng;

      if (h.orbitPhase !== 'release') {
        const orbitR = h.orbitR || 150;
        if (!h.captured && dist <= orbitR * 1.48) {
          h.captured = true;
        }
        if (h.captured || dist < orbitR * 1.95) {
          h.sweptAngle += dAng;
        }

        if (h.captured) {
          h.captureTime = (h.captureTime || 0) + effDt;
          // Radial gravitational capture: strictly attractive central pull with natural Keplerian curvature
          const vRad = h.vx * radX + h.vy * radY;
          const tVx = h.vx - vRad * radX;
          const tVy = h.vy - vRad * radY;
          const vTanSq = tVx * tVx + tVy * tVy;
          const aCent = vTanSq / Math.max(dist, orbitR * 0.72);
          const radErr = dist - orbitR;
          const aWell = radErr >= 0 ? radErr * 7.4 : radErr * 5.2;
          const maxPull = (h.speed * h.speed / orbitR) * 3.6;
          const aIn = Math.max(0, Math.min(maxPull, aCent + aWell + vRad * 2.8));
          h.vx += inX * aIn * effDt;
          h.vy += inY * aIn * effDt;

          // Kepler's 2nd law feel: accelerate subtly at closest approach, cruise fast around the wide arc
          const keplerBoost = Math.max(0.97, Math.min(1.22, orbitR / Math.max(dist, orbitR * 0.74)));
          const desiredSpeed = h.speed * keplerBoost;
          const curSpd = Math.sqrt(h.vx * h.vx + h.vy * h.vy);
          if (curSpd > 1) {
            const nextSpd = curSpd + (desiredSpeed - curSpd) * Math.min(1, effDt * 4.6);
            const scaleSpd = nextSpd / curSpd;
            h.vx *= scaleSpd;
            h.vy *= scaleSpd;
          }
        } else {
          // Approach phase: central gravitational pull bends the incoming high-speed path toward the player
          const mu = h.speed * h.speed * orbitR * 0.78;
          const softSq = orbitR * orbitR * 0.24;
          const aGrav = mu / (distSq + softSq);
          h.vx += inX * aGrav * effDt;
          h.vy += inY * aGrav * effDt;

          const curSpdSq = h.vx * h.vx + h.vy * h.vy;
          const maxApproachSpd = h.speed * 1.18;
          if (curSpdSq > maxApproachSpd * maxApproachSpd) {
            const clampS = maxApproachSpd / Math.sqrt(curSpdSq);
            h.vx *= clampS;
            h.vy *= clampS;
          }
        }

        // Release into high-speed tangential slingshot after ~1 full lap (or breakaway if player dashes far out)
        const completedLap = Math.abs(h.sweptAngle) >= (h.targetSweep || Math.PI * 2);
        const escapedWell = h.captured && dist > orbitR * 2.45;
        const timedOut = (h.captureTime || 0) >= 3.25 || (!h.captured && h.totalTime >= 2.8);
        if (completedLap || escapedWell || timedOut) {
          h.orbitPhase = 'release';
          h.releaseFade = 0.22;
          if (completedLap) {
            spawnParticles(h.x, h.y, '#ff2e88', 6, 45, 160, 1.5, 3.0);
          }
        }
      } else {
        // Smooth gravity taper-off -> crisp tangential slingshot exit off-screen
        if (h.releaseFade > 0) {
          h.releaseFade = Math.max(0, h.releaseFade - effDt);
          const fadeRatio = h.releaseFade / 0.22;
          const orbitR = h.orbitR || 150;
          const aTail = (h.speed * h.speed / Math.max(dist, orbitR * 0.75)) * 0.28 * fadeRatio;
          h.vx += inX * aTail * effDt;
          h.vy += inY * aTail * effDt;
        }
        const escapeSpeed = h.speed * 1.18;
        const curSpdSq = h.vx * h.vx + h.vy * h.vy;
        if (curSpdSq > 1 && curSpdSq < escapeSpeed * escapeSpeed) {
          const curSpd = Math.sqrt(curSpdSq);
          const nextSpd = curSpd + (escapeSpeed - curSpd) * Math.min(1, effDt * 6.0);
          const scaleSpd = nextSpd / curSpd;
          h.vx *= scaleSpd;
          h.vy *= scaleSpd;
        }
      }

      h.x += h.vx * effDt;
      h.y += h.vy * effDt;
      h.rot = Math.atan2(h.vy, h.vx);
      pushHazardTrail(h, 26);
    } else {
      h.rot += h.rotSpeed * dt * hazardTimeScale;
      // Curve meteors slightly near active gravity vortices (squared distance check)
      for (let vIdx = 0; vIdx < vortices.length; vIdx++) {
        const v = vortices[vIdx];
        if (v.phase !== 'active') continue;
        const vdx = v.x - h.x;
        const vdy = v.y - h.y;
        const vDistSq = vdx * vdx + vdy * vdy;
        if (vDistSq < v.pullRadius * v.pullRadius && vDistSq > 144) {
          const vdist = Math.sqrt(vDistSq);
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

    if (h.type !== 'splitter' && h.type !== 'bolt' && h.type !== 'slingshot') {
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
          removeAtFast(hazards, i);
          intercepted = true;
          break;
        }
      }
      if (intercepted) continue;
    }

    // Subtle ember trail (uses pooled particles — zero allocation)
    if (particles.length < MAX_PARTICLES - 20 && Math.random() < 0.22) {
      pushParticle(
        h.x + (Math.random() - 0.5) * h.r * 0.8,
        h.y + (Math.random() - 0.5) * h.r * 0.8,
        -h.vx * 0.15,
        -h.vy * 0.15,
        1.6 + Math.random() * 1.8,
        h.color,
        0.28,
        0.28
      );
    }

    // Collision with Player (squared distance check)
    const pdx = player.x - h.x;
    const pdy = player.y - h.y;
    const colR = player.radius + h.r * 0.82;
    if (pdx * pdx + pdy * pdy < colR * colR) {
      if (typeof isPlayerInvulnerable === 'function' ? !isPlayerInvulnerable() : player.invuln <= 0) {
        removeAtFast(hazards, i);
        damagePlayer('SHIELD HIT!');
        if (state !== 'playing') return;
        // Aegis Pulse inside damagePlayer() may splice additional hazards; clamp loop index safely
        i = Math.min(i, hazards.length);
      }
      continue;
    }

    if (h.type === 'slingshot') {
      const margin = h.orbitPhase === 'release' ? 110 : 240;
      if (
        h.totalTime > 6.5 ||
        h.y > height + margin ||
        h.y < -margin ||
        h.x < -margin ||
        h.x > width + margin
      ) {
        removeAtFast(hazards, i);
      }
    } else if (h.y > height + 80 || h.y < -120 || h.x < -120 || h.x > width + 120) {
      removeAtFast(hazards, i);
    }
  }

  updateHUD();
}
