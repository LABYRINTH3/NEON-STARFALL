/* NEON STARFALL | js/render/player.js | Player ship, trail, auras, orbital satellites (zero shadowBlur) */

let cachedHullGrad = null;

function getHullGradient() {
  if (!cachedHullGrad) {
    cachedHullGrad = ctx.createLinearGradient(0, -20, 0, 16);
    cachedHullGrad.addColorStop(0, '#ffffff');
    cachedHullGrad.addColorStop(0.55, '#67e8f9');
    cachedHullGrad.addColorStop(1, '#3b82f6');
  }
  return cachedHullGrad;
}

function drawPlayer() {
  if (state === 'gameover') return;
  if (player.invuln > 0 && Math.floor(player.invuln * 16) % 2 === 0) return;

  // Luminous Plasma Trail
  const trailLen = player.trail.length;
  if (trailLen > 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const trailRgb = overdriveTimer > 0 ? '#fbbf24' : '#22d3ee';
    const maxAlpha = overdriveTimer > 0 ? 0.65 : 0.6;
    ctx.strokeStyle = trailRgb;
    for (let i = 1; i < trailLen; i++) {
      const p0 = player.trail[i - 1];
      const p1 = player.trail[i];
      const ratio = i / trailLen;
      ctx.globalAlpha = ratio * maxAlpha;
      ctx.lineWidth = ratio * 10;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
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
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(player.x, player.y, cRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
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
  ctx.rotate(player.tilt);

  // Overdrive or Nova Ready Aura + Ship outer glow (hardware-blitted glow sprite)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const shipGlowColor = overdriveTimer > 0 ? '#fbbf24' : '#22d3ee';
  drawGlow(0, -2, 32, shipGlowColor, 0.72);
  if (overdriveTimer > 0 || novaCharge >= 100) {
    const auraR = 34 + Math.sin(performance.now() * 0.01) * 4;
    drawGlow(0, 0, auraR, overdriveTimer > 0 ? '#fbbf24' : '#a855f7', 0.85);
  }
  ctx.restore();

  // Thruster flame
  const flameLen = 14 + Math.random() * 10;
  ctx.fillStyle = overdriveTimer > 0 ? 'rgba(251, 191, 36, 0.85)' : 'rgba(34, 211, 238, 0.85)';
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.lineTo(6, 10);
  ctx.lineTo(0, 10 + flameLen);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-3.2, 10);
  ctx.lineTo(3.2, 10);
  ctx.lineTo(0, 10 + flameLen * 0.55);
  ctx.closePath();
  ctx.fill();

  // Main starfighter hull
  ctx.fillStyle = getHullGradient();
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.lineTo(17, 13);
  ctx.lineTo(6, 9);
  ctx.lineTo(0, 15);
  ctx.lineTo(-6, 9);
  ctx.lineTo(-17, 13);
  ctx.closePath();
  ctx.fill();

  // Inner cockpit crystal
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(5, 3);
  ctx.lineTo(0, 6);
  ctx.lineTo(-5, 3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(2.6, 1);
  ctx.lineTo(0, 3);
  ctx.lineTo(-2.6, 1);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
