/* NEON STARFALL | js/render/player.js | Multi-ship renderer, trails, auras, orbital satellites (zero shadowBlur) */

const shipHullGradCache = new Map();
const DASH_GUIDE = [5, 6];
const DASH_CHRONO = [7, 7];
const DASH_CLEAR = [];

function getShipHullGradient(ship) {
  let grad = shipHullGradCache.get(ship.id);
  if (grad) return grad;

  if (ship.id === 'saucer') {
    grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 18);
    grad.addColorStop(0, ship.hullStops[0]);
    grad.addColorStop(0.5, ship.hullStops[1]);
    grad.addColorStop(1, ship.hullStops[2]);
  } else {
    grad = ctx.createLinearGradient(0, -22, 0, 16);
    grad.addColorStop(0, ship.hullStops[0]);
    grad.addColorStop(0.52, ship.hullStops[1]);
    grad.addColorStop(1, ship.hullStops[2]);
  }
  shipHullGradCache.set(ship.id, grad);
  return grad;
}

function drawFlameJet(x, y, halfW, len, outerColor) {
  ctx.fillStyle = outerColor;
  ctx.beginPath();
  ctx.moveTo(x - halfW, y);
  ctx.lineTo(x + halfW, y);
  ctx.lineTo(x, y + len);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - halfW * 0.52, y);
  ctx.lineTo(x + halfW * 0.52, y);
  ctx.lineTo(x, y + len * 0.54);
  ctx.closePath();
  ctx.fill();
}

function drawShipModel(ship, flameColor, nowMs) {
  const flameLen = 13 + Math.random() * 9;
  const hullGrad = getShipHullGradient(ship);

  if (ship.id === 'interceptor') {
    // Twin Fang: dual forward-prong interceptor with twin thruster jets
    drawFlameJet(-9, 13, 4.2, flameLen * 0.95, flameColor);
    drawFlameJet(9, 13, 4.2, flameLen * 0.95, flameColor);

    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(-8, -20);
    ctx.lineTo(-3, -5);
    ctx.lineTo(3, -5);
    ctx.lineTo(8, -20);
    ctx.lineTo(14, 0);
    ctx.lineTo(18, 13);
    ctx.lineTo(9, 15);
    ctx.lineTo(6, 8);
    ctx.lineTo(-6, 8);
    ctx.lineTo(-9, 15);
    ctx.lineTo(-18, 13);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();

    // Central bridge cockpit
    ctx.fillStyle = ship.cockpitOuter;
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(4.8, 3.5);
    ctx.lineTo(0, 7.2);
    ctx.lineTo(-4.8, 3.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = ship.cockpitInner;
    ctx.beginPath();
    ctx.moveTo(0, -2.2);
    ctx.lineTo(2.4, 2.8);
    ctx.lineTo(0, 5);
    ctx.lineTo(-2.4, 2.8);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (ship.id === 'stealth') {
    // Phantom Delta: angular stealth wing with wide neon slit thruster
    drawFlameJet(0, 11, 6.8, flameLen * 0.85, flameColor);

    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(19, 7);
    ctx.lineTo(14, 14);
    ctx.lineTo(7, 9);
    ctx.lineTo(0, 14);
    ctx.lineTo(-7, 9);
    ctx.lineTo(-14, 14);
    ctx.lineTo(-19, 7);
    ctx.closePath();
    ctx.fill();

    // Stealth faceted ridge highlight
    ctx.strokeStyle = 'rgba(236, 253, 245, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(0, 13);
    ctx.stroke();

    // Angular visor cockpit
    ctx.fillStyle = ship.cockpitOuter;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(7.2, 1);
    ctx.lineTo(0, 4.2);
    ctx.lineTo(-7.2, 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = ship.cockpitInner;
    ctx.beginPath();
    ctx.moveTo(-4.8, -0.8);
    ctx.lineTo(0, -6.2);
    ctx.lineTo(4.8, -0.8);
    ctx.lineTo(0, 1.4);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (ship.id === 'phoenix') {
    // Solar Phoenix: swept feathered dual-wings with tri-flare afterburner
    drawFlameJet(0, 14, 5.2, flameLen * 1.12, flameColor);
    drawFlameJet(-11, 12, 2.6, flameLen * 0.55, flameColor);
    drawFlameJet(11, 12, 2.6, flameLen * 0.55, flameColor);

    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(6, -5);
    ctx.lineTo(19, 2);
    ctx.lineTo(12, 7);
    ctx.lineTo(16, 15);
    ctx.lineTo(5, 10);
    ctx.lineTo(0, 16);
    ctx.lineTo(-5, 10);
    ctx.lineTo(-16, 15);
    ctx.lineTo(-12, 7);
    ctx.lineTo(-19, 2);
    ctx.lineTo(-6, -5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = ship.cockpitOuter;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(4.2, 3);
    ctx.lineTo(0, 7.2);
    ctx.lineTo(-4.2, 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = ship.cockpitInner;
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(2.2, 1.8);
    ctx.lineTo(0, 4.4);
    ctx.lineTo(-2.2, 1.8);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (ship.id === 'valkyrie') {
    // Crimson Valkyrie: needle-nose canard interceptor with twin rear jets
    drawFlameJet(-4.8, 13, 3.3, flameLen * 0.98, flameColor);
    drawFlameJet(4.8, 13, 3.3, flameLen * 0.98, flameColor);

    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(4, -8);
    ctx.lineTo(13, -5);
    ctx.lineTo(6, 0);
    ctx.lineTo(18, 14);
    ctx.lineTo(7, 11);
    ctx.lineTo(4, 15);
    ctx.lineTo(0, 11);
    ctx.lineTo(-4, 15);
    ctx.lineTo(-7, 11);
    ctx.lineTo(-18, 14);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-13, -5);
    ctx.lineTo(-4, -8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = ship.cockpitOuter;
    ctx.beginPath();
    ctx.moveTo(0, -12.5);
    ctx.lineTo(3.5, 2);
    ctx.lineTo(0, 6);
    ctx.lineTo(-3.5, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = ship.cockpitInner;
    ctx.beginPath();
    ctx.moveTo(0, -9.8);
    ctx.lineTo(1.9, 1.2);
    ctx.lineTo(0, 3.8);
    ctx.lineTo(-1.9, 1.2);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (ship.id === 'saucer') {
    // Cosmo UFO: glowing grav-disc with rotating perimeter lights and glass dome
    const pulseR = 16.5 + Math.sin(nowMs * 0.008) * 1.4;
    ctx.strokeStyle = flameColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, pulseR + 2.2, 0, Math.PI * 2);
    ctx.stroke();

    // Main saucer hull
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating perimeter running lights
    const spin = nowMs * 0.0032;
    for (let k = 0; k < 6; k++) {
      const ang = spin + (k / 6) * Math.PI * 2;
      const lx = Math.cos(ang) * 12.2;
      const ly = Math.sin(ang) * 12.2;
      ctx.fillStyle = k % 2 === 0 ? '#5eead4' : '#f0abfc';
      ctx.beginPath();
      ctx.arc(lx, ly, 1.85, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center crystal glass dome
    ctx.fillStyle = ship.cockpitOuter;
    ctx.strokeStyle = '#99f6e4';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ship.cockpitInner;
    ctx.beginPath();
    ctx.arc(-1.8, -1.8, 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-2.6, -2.6, 1.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Default: Classic Starfighter
  drawFlameJet(0, 10, 6, flameLen, flameColor);

  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.lineTo(17, 13);
  ctx.lineTo(6, 9);
  ctx.lineTo(0, 15);
  ctx.lineTo(-6, 9);
  ctx.lineTo(-17, 13);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = ship.cockpitOuter;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(5, 3);
  ctx.lineTo(0, 6);
  ctx.lineTo(-5, 3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = ship.cockpitInner;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(2.6, 1);
  ctx.lineTo(0, 3);
  ctx.lineTo(-2.6, 1);
  ctx.closePath();
  ctx.fill();
}

function drawPointerOffsetGuide() {
  if (state !== 'playing' || !pointer.active) return;
  if (!pointer.softCatchupActive && !pointer.augmentInvuln) return;

  const dx = pointer.x - player.x;
  const dy = pointer.y - player.y;
  const distSq = dx * dx + dy * dy;
  if (!Number.isFinite(distSq) || distSq <= 576) return;
  const dist = Math.sqrt(distSq);

  const fade = Math.min(1, (dist - 24) / 72);
  const ship = typeof getCurrentShip === 'function' ? getCurrentShip() : null;
  const accent = (ship && ship.accent) ? ship.accent : '#22d3ee';
  const ux = dx / dist;
  const uy = dy / dist;
  const nowMs = frameNowMs || performance.now();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (dist > 30) {
    const x1 = player.x + ux * 21;
    const y1 = player.y + uy * 21;
    const x2 = pointer.x - ux * 8;
    const y2 = pointer.y - uy * 8;

    // Soft outer hairline aura
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.16 * fade;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Crisp animated dashed guide tether (accelerates subtly as ship nears cursor)
    const prox = pointer.initCatchupDist > 0
      ? Math.max(0, Math.min(1, 1 - dist / pointer.initCatchupDist))
      : 0;
    ctx.globalAlpha = 0.56 * fade;
    ctx.lineWidth = 1.25;
    ctx.setLineDash(DASH_GUIDE);
    ctx.lineDashOffset = -(nowMs * (0.032 + prox * 0.06));
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash(DASH_CLEAR);
    ctx.lineDashOffset = 0;
  }

  // Subtle cursor target reticle
  if (typeof drawGlow === 'function') {
    ctx.globalAlpha = 1;
    drawGlow(pointer.x, pointer.y, 14, accent, 0.36 * fade);
  }
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.62 * fade;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(pointer.x, pointer.y, 6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.78 * fade;
  ctx.beginPath();
  ctx.arc(pointer.x, pointer.y, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPlayer() {
  if (state === 'gameover') return;
  const nowMs = frameNowMs || performance.now();
  const invulnNow = typeof isPlayerInvulnerable === 'function'
    ? isPlayerInvulnerable()
    : player.invuln > 0;
  if (invulnNow) {
    const blinkClock = player.invuln > 0 ? player.invuln : nowMs * 0.001;
    if (Math.floor(blinkClock * 16) % 2 === 0) return;
  }

  const ship = typeof getCurrentShip === 'function'
    ? getCurrentShip()
    : {
        id: 'starfighter',
        accent: '#22d3ee',
        trail: '#22d3ee',
        flame: 'rgba(34, 211, 238, 0.85)',
        hullStops: ['#ffffff', '#67e8f9', '#3b82f6'],
        cockpitOuter: '#0f172a',
        cockpitInner: '#e0f2fe'
      };

  // Luminous Plasma Trail (6 gently blended continuous ribbon passes from O(1) ring buffer — 3.5x fewer strokes & zero beading)
  const trailLen = player.trail.length;
  if (trailLen > 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const trailRgb = overdriveTimer > 0 ? '#fbbf24' : ship.trail;
    const maxAlpha = overdriveTimer > 0 ? 0.65 : 0.6;
    const head = (player.trailHead || 0) % trailLen;
    const tr = player.trail;
    ctx.strokeStyle = trailRgb;

    const strokePlayerPass = (startOffset, widthPx, alphaMult) => {
      if (startOffset >= trailLen - 1) return;
      ctx.globalAlpha = maxAlpha * alphaMult;
      ctx.lineWidth = widthPx;
      ctx.beginPath();
      let idx = (head + startOffset) % trailLen;
      ctx.moveTo(tr[idx].x, tr[idx].y);
      for (let i = startOffset + 1; i < trailLen; i++) {
        idx = idx + 1 === trailLen ? 0 : idx + 1;
        ctx.lineTo(tr[idx].x, tr[idx].y);
      }
      ctx.stroke();
    };

    strokePlayerPass(0, 2.0, 0.16);
    strokePlayerPass(Math.floor(trailLen * 0.16), 3.4, 0.15);
    strokePlayerPass(Math.floor(trailLen * 0.32), 4.8, 0.15);
    strokePlayerPass(Math.floor(trailLen * 0.48), 6.2, 0.15);
    strokePlayerPass(Math.floor(trailLen * 0.64), 7.7, 0.16);
    strokePlayerPass(Math.floor(trailLen * 0.78), 9.2, 0.18);
    ctx.restore();
  }

  // Chrono Field Slow Aura
  const chronoLv = getAug('chrono_field');
  if (chronoLv > 0 && state === 'playing') {
    const cRad = 100 + chronoLv * 15;
    ctx.save();
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.22)';
    ctx.fillStyle = 'rgba(103, 232, 249, 0.035)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash(DASH_CHRONO);
    ctx.beginPath();
    ctx.arc(player.x, player.y, cRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash(DASH_CLEAR);
    ctx.restore();
  }

  // Orbital Sentinel Satellites (pre-baked glow sprite instead of shadowBlur)
  const orbCount = getAug('orbital');
  if (orbCount > 0 && state !== 'gameover') {
    const orbitR = 46;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let oi = 0; oi < orbCount; oi++) {
      const ready = orbitalCooldowns[oi] <= 0;
      const oa = orbitAngle + (oi / orbCount) * Math.PI * 2;
      const ox = player.x + Math.cos(oa) * orbitR;
      const oy = player.y + Math.sin(oa) * orbitR;
      if (ready) {
        drawGlow(ox, oy, 16, '#34d399', 0.85);
      }
      ctx.globalAlpha = ready ? 1 : 0.28;
      ctx.fillStyle = ready ? '#ffffff' : '#0f766e';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox, oy, ready ? 6.2 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(ship.id === 'saucer' ? player.tilt * 0.45 : player.tilt);

  // Overdrive or Nova Ready Aura + Ship outer glow (hardware-blitted glow sprite)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const shipGlowColor = overdriveTimer > 0 ? '#fbbf24' : ship.accent;
  drawGlow(0, -2, 32, shipGlowColor, 0.74);
  if (overdriveTimer > 0 || novaCharge >= 100) {
    const auraR = 34 + Math.sin(nowMs * 0.01) * 4;
    drawGlow(0, 0, auraR, overdriveTimer > 0 ? '#fbbf24' : '#a855f7', 0.85);
  }
  ctx.restore();

  const flameColor = overdriveTimer > 0 ? 'rgba(251, 191, 36, 0.9)' : ship.flame;
  drawShipModel(ship, flameColor, nowMs);

  ctx.restore();
}
