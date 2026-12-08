/* NEON STARFALL | js/render/scene.js | Full-frame render() */

function render() {
  ctx.save();

  // Apply screen shake
  if (shakeIntensity > 0.2) {
    const sx = (Math.random() - 0.5) * shakeIntensity;
    const sy = (Math.random() - 0.5) * shakeIntensity;
    ctx.translate(sx, sy);
  }

  // Deep space base gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#040614');
  bgGrad.addColorStop(0.55, '#090e28');
  bgGrad.addColorStop(1, '#120a2a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-20, -20, width + 40, height + 40);

  // Volumetric Nebulae
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < nebulae.length; i++) {
    const n = nebulae[i];
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Perspective Synth Grid
  drawSynthGrid();

  // Parallax Twinkling Starfield
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const alpha = 0.45 + 0.55 * Math.sin(s.twinkle);
    ctx.fillStyle = `hsla(${s.hue}, 90%, 88%, ${alpha})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Energy Orbs
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < orbs.length; i++) {
    const o = orbs[i];
    ctx.save();
    ctx.translate(o.x, o.y);

    // Halo
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, o.r * 2.5);
    halo.addColorStop(0, o.golden ? 'rgba(251, 191, 36, 0.75)' : 'rgba(34, 211, 238, 0.7)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, o.r * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Soft, rounded luminous collectible orb + gentle orbiting ring (friendly silhouette)
    ctx.rotate(o.rot);
    ctx.strokeStyle = o.golden ? 'rgba(253, 224, 71, 0.7)' : 'rgba(103, 232, 249, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, o.r * 1.35, o.r * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();

    const coreG = ctx.createRadialGradient(0, 0, 1, 0, 0, o.r * 0.92);
    coreG.addColorStop(0, '#ffffff');
    coreG.addColorStop(0.55, o.golden ? '#fde047' : '#67e8f9');
    coreG.addColorStop(1, o.golden ? '#f59e0b' : '#06b6d4');
    ctx.fillStyle = coreG;
    ctx.beginPath();
    ctx.arc(0, 0, o.r * 0.88, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();

  // Powerups
  for (let i = 0; i < powerups.length; i++) {
    const p = powerups[i];
    const col = p.kind === 'shield' ? '#34d399' : '#fbbf24';
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.shadowBlur = 18;
    ctx.shadowColor = col;

    // Soft glowing circular collectible capsule
    ctx.strokeStyle = col;
    ctx.fillStyle = p.kind === 'shield' ? 'rgba(16, 185, 129, 0.28)' : 'rgba(245, 158, 11, 0.28)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(p.rot);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Inner icon
    ctx.rotate(-p.rot);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.kind === 'shield' ? '+' : '★', 0, 1);
    ctx.restore();
  }

  // Gravity Vortices
  for (let i = 0; i < vortices.length; i++) {
    const v = vortices[i];
    ctx.save();
    ctx.translate(v.x, v.y);
    const formDur = v.maxForming || 0.85;
    const rawScale = v.phase === 'forming'
      ? 1 - v.timer / formDur
      : (v.phase === 'collapse' ? v.timer / 0.35 : 1);
    const scale = Math.max(0.01, Math.min(1, rawScale));

    // Outer gravitational pull field
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const outerR = Math.max(1, v.pullRadius * scale);
    const innerR = Math.min(outerR * 0.5, Math.max(0, v.coreRadius * 0.5));
    const fieldGrad = ctx.createRadialGradient(0, 0, innerR, 0, 0, outerR);
    fieldGrad.addColorStop(0, 'rgba(168, 85, 247, 0.34)');
    fieldGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.12)');
    fieldGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fieldGrad;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Swirling accretion arcs
    ctx.rotate(v.rot);
    ctx.strokeStyle = v.phase === 'active' ? 'rgba(192, 132, 252, 0.85)' : 'rgba(103, 232, 249, 0.45)';
    ctx.lineWidth = 2.4;
    for (let a = 0; a < 3; a++) {
      const startA = (a / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, (v.coreRadius + 14 + a * 12) * scale), startA, startA + 1.35);
      ctx.stroke();
    }
    ctx.restore();

    // Event horizon core
    ctx.fillStyle = '#03040c';
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 18;
    ctx.shadowColor = '#a855f7';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, v.coreRadius * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Plasma Laser Sweepers
  for (let i = 0; i < lasers.length; i++) {
    const l = lasers[i];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (l.phase === 'telegraph') {
      const progress = 1 - l.timer / l.maxTelegraph;
      const pulse = 0.45 + 0.55 * Math.sin(performance.now() * 0.028);
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.25 + progress * 0.55 * pulse})`;
      ctx.lineWidth = 2 + progress * 3;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const alpha = l.phase === 'fade' ? Math.max(0, l.timer / 0.22) : 1;
      const beamW = l.width * (l.phase === 'fade' ? alpha : (0.9 + Math.random() * 0.22));
      // Outer magenta glow
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.55 * alpha})`;
      ctx.lineWidth = beamW * 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      // Inner white-hot core
      ctx.strokeStyle = `rgba(255, 241, 242, ${0.95 * alpha})`;
      ctx.lineWidth = beamW * 0.52;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hazards
  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.rot);
    ctx.shadowBlur = 18;
    ctx.shadowColor = h.color;

    if (h.type === 'splitter') {
      // Countdown warning ring
      const fuseRatio = Math.max(0, h.fuse / h.maxFuse);
      ctx.save();
      ctx.rotate(-h.rot);
      ctx.strokeStyle = fuseRatio < 0.35 ? '#fb7185' : '#c084fc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, h.r + 7 + fuseRatio * 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - fuseRatio));
      ctx.stroke();
      ctx.restore();

      // Octagonal cluster mine body
      ctx.fillStyle = '#2e1065';
      ctx.strokeStyle = fuseRatio < 0.35 ? '#fda4af' : '#e879f9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const rad = k % 2 === 0 ? h.r : h.r * 0.68;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = fuseRatio < 0.35 ? '#ffffff' : '#f0abfc';
      ctx.beginPath();
      ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (h.type === 'bolt') {
      // Sharp diamond plasma dart with dark core + hot crimson rim
      ctx.fillStyle = '#2a0618';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(h.r * 1.65, 0);
      ctx.lineTo(0, h.r * 0.72);
      ctx.lineTo(-h.r * 1.35, 0);
      ctx.lineTo(0, -h.r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (h.type === 'seeker') {
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -h.r - 3);
      ctx.lineTo(h.r, h.r * 0.85);
      ctx.lineTo(0, h.r * 0.35);
      ctx.lineTo(-h.r, h.r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, h.r);
      grad.addColorStop(0, '#1f0510');
      grad.addColorStop(0.55, '#881337');
      grad.addColorStop(1, h.color);
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let k = 0; k < h.verts.length; k++) {
        const v = h.verts[k];
        const vx = Math.cos(v.ang) * v.dist;
        const vy = Math.sin(v.ang) * v.dist;
        if (k === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // Player
  drawPlayer();

  // Shockwaves
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < shockwaves.length; i++) {
    const sw = shockwaves[i];
    if (sw.r <= 0) continue;
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.lineWidth = sw.lineWidth;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Particles
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const alpha = Math.max(0, p.life / p.maxLife);
    const pr = p.size * alpha;
    if (pr <= 0.1) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Floating Score Popups
  for (let i = 0; i < floatTexts.length; i++) {
    const ft = floatTexts[i];
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${ft.size}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.shadowBlur = 10;
    ctx.shadowColor = ft.color;
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // Screen Flash
  if (flashAlpha > 0.01) {
    ctx.fillStyle = flashColor;
    ctx.globalAlpha = flashAlpha;
    ctx.fillRect(-20, -20, width + 40, height + 40);
  }

  ctx.restore();
}
