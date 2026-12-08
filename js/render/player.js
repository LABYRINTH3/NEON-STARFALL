/* NEON STARFALL | js/render/player.js | Player ship, trail, auras, orbital satellites */

function drawPlayer() {
  if (state === 'gameover') return;
  if (player.invuln > 0 && Math.floor(player.invuln * 16) % 2 === 0) return;

  // Luminous Plasma Trail
  if (player.trail.length > 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 1; i < player.trail.length; i++) {
      const p0 = player.trail[i - 1];
      const p1 = player.trail[i];
      const ratio = i / player.trail.length;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = overdriveTimer > 0
        ? `rgba(251, 191, 36, ${ratio * 0.65})`
        : `rgba(34, 211, 238, ${ratio * 0.6})`;
      ctx.lineWidth = ratio * 10;
      ctx.lineCap = 'round';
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

  // Orbital Sentinel Satellites (dim while recharging)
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
      ctx.shadowBlur = ready ? 14 : 4;
      ctx.shadowColor = '#34d399';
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

  // Overdrive or Nova Ready Aura
  if (overdriveTimer > 0 || novaCharge >= 100) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = 28 + Math.sin(performance.now() * 0.01) * 4;
    const auraColor = overdriveTimer > 0 ? 'rgba(251, 191, 36, 0.35)' : 'rgba(168, 85, 247, 0.32)';
    const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, auraR);
    grad.addColorStop(0, auraColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Thruster flame
  const flameLen = 14 + Math.random() * 10;
  const flameGrad = ctx.createLinearGradient(0, 10, 0, 10 + flameLen);
  flameGrad.addColorStop(0, '#ffffff');
  flameGrad.addColorStop(0.4, overdriveTimer > 0 ? '#fbbf24' : '#22d3ee');
  flameGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = flameGrad;
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.lineTo(6, 10);
  ctx.lineTo(0, 10 + flameLen);
  ctx.closePath();
  ctx.fill();

  // Ship outer glow
  ctx.shadowBlur = 18;
  ctx.shadowColor = overdriveTimer > 0 ? '#fbbf24' : '#22d3ee';

  // Main starfighter hull
  const hullGrad = ctx.createLinearGradient(0, -20, 0, 16);
  hullGrad.addColorStop(0, '#ffffff');
  hullGrad.addColorStop(0.55, '#67e8f9');
  hullGrad.addColorStop(1, '#3b82f6');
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

  // Inner cockpit crystal
  ctx.shadowBlur = 8;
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
