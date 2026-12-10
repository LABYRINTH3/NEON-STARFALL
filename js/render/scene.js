/* NEON STARFALL | js/render/scene.js | Full-frame render() optimized with cached sprites, batched paths & zero shadowBlur */

const TWO_PI = Math.PI * 2;
const DASH_EMPTY = [];
const DASH_POWERUP = [5, 5];
const DASH_LASER = [12, 10];

// Precomputed unit coordinates for 8-point Cluster Splitter Mine star (0 trig calls per frame)
const SPLITTER_STAR_UNIT = [];
for (let _k = 0; _k < 8; _k++) {
  const _a = (_k / 8) * TWO_PI;
  const _scale = _k % 2 === 0 ? 1 : 0.68;
  SPLITTER_STAR_UNIT.push({ x: Math.cos(_a) * _scale, y: Math.sin(_a) * _scale });
}

function render() {
  ctx.save();

  // Apply screen shake
  if (shakeIntensity > 0.2) {
    const sx = (Math.random() - 0.5) * shakeIntensity;
    const sy = (Math.random() - 0.5) * shakeIntensity;
    ctx.translate(sx, sy);
  }

  // Deep space base gradient (cached per canvas height)
  ctx.fillStyle = getBackgroundGradient();
  ctx.fillRect(-20, -20, width + 40, height + 40);

  // Volumetric Nebulae (pre-baked offscreen sprites)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < nebulae.length; i++) {
    const n = nebulae[i];
    if (n.sprite) {
      const d = n.r * 2;
      ctx.drawImage(n.sprite, n.x - n.r, n.y - n.r, d, d);
    } else {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Perspective Synth Grid
  drawSynthGrid();

  // Parallax Twinkling Starfield (small stars use fillRect, large stars blit cached crisp disc sprites)
  ctx.save();
  let lastStarColor = '';
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    ctx.globalAlpha = 0.45 + 0.55 * Math.sin(s.twinkle);
    const d = s.r * 2;
    if (s.r < 1.35) {
      if (s.color !== lastStarColor) {
        lastStarColor = s.color;
        ctx.fillStyle = lastStarColor;
      }
      ctx.fillRect(s.x - s.r, s.y - s.r, d, d);
    } else {
      ctx.drawImage(getDotSprite(s.color), s.x - s.r, s.y - s.r, d, d);
    }
  }
  ctx.restore();

  // Energy Orbs (Pass 1: pre-baked sprite blits | Pass 2: 2 batched ring strokes, zero save/translate/rotate)
  if (orbs.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    let hasNormal = false;
    let hasGolden = false;
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const sp = getOrbSprite(o.golden);
      ctx.drawImage(sp.canvas, o.x - sp.half, o.y - sp.half);
      if (o.golden) hasGolden = true;
      else hasNormal = true;
    }

    ctx.lineWidth = 1.6;
    if (hasNormal) {
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
      ctx.beginPath();
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        if (o.golden) continue;
        const rx = o.r * 1.35;
        const ry = o.r * 0.62;
        ctx.moveTo(o.x + Math.cos(o.rot) * rx, o.y + Math.sin(o.rot) * rx);
        ctx.ellipse(o.x, o.y, rx, ry, o.rot, 0, TWO_PI);
      }
      ctx.stroke();
    }
    if (hasGolden) {
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
      ctx.beginPath();
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        if (!o.golden) continue;
        const rx = o.r * 1.35;
        const ry = o.r * 0.62;
        ctx.moveTo(o.x + Math.cos(o.rot) * rx, o.y + Math.sin(o.rot) * rx);
        ctx.ellipse(o.x, o.y, rx, ry, o.rot, 0, TWO_PI);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Powerups
  for (let i = 0; i < powerups.length; i++) {
    const p = powerups[i];
    const col = p.kind === 'shield' ? '#34d399' : '#fde047';
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(0, 0, p.r * 2.1, col, 0.85);
    ctx.globalCompositeOperation = 'source-over';

    ctx.strokeStyle = col;
    ctx.fillStyle = p.kind === 'shield' ? 'rgba(16, 185, 129, 0.28)' : 'rgba(253, 224, 71, 0.24)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.kind === 'shield' ? '+' : '★', 0, 1);

    ctx.rotate(p.rot);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash(DASH_POWERUP);
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 4.5, 0, TWO_PI);
    ctx.stroke();
    ctx.setLineDash(DASH_EMPTY);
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

    // Outer gravitational pull field (blitted glow sprite + swirling arcs)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const outerR = Math.max(1, v.pullRadius * scale);
    drawGlow(0, 0, outerR, '#a855f7', 0.55);
    drawGlow(0, 0, Math.max(8, v.coreRadius * 2.1 * scale), '#c084fc', 0.8);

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
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, v.coreRadius * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Plasma Laser Sweepers (zero per-frame rgba string allocations)
  if (lasers.length > 0) {
    const nowMs = frameNowMs || performance.now();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < lasers.length; i++) {
      const l = lasers[i];
      if (l.phase === 'telegraph') {
        const progress = 1 - l.timer / l.maxTelegraph;
        const pulse = 0.45 + 0.55 * Math.sin(nowMs * 0.028);
        ctx.strokeStyle = '#f43f5e';
        ctx.globalAlpha = 0.25 + progress * 0.55 * pulse;
        ctx.lineWidth = 2 + progress * 3;
        ctx.setLineDash(DASH_LASER);
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);
      } else {
        const alpha = l.phase === 'fade' ? Math.max(0, l.timer / 0.22) : 1;
        const beamW = l.width * (l.phase === 'fade' ? alpha : (0.9 + Math.random() * 0.22));
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#f43f5e';
        ctx.globalAlpha = 0.55 * alpha;
        ctx.lineWidth = beamW * 1.9;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();

        ctx.strokeStyle = '#fff1f2';
        ctx.globalAlpha = 0.95 * alpha;
        ctx.lineWidth = beamW * 0.52;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Hazards: Pass 1 — fast batched hardware-blitted neon glows & slingshot orbital trails
  if (hazards.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (h.type === 'slingshot') {
        const isReleasing = h.orbitPhase === 'release';
        // Continuous multi-pass silky comet ribbon trail from O(1) circular ring buffer (5 stroke calls)
        const tr = h.trail;
        if (tr && tr.length > 1) {
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          const len = tr.length;
          const head = h.trailHead || 0;
          const newestIdx = (head + len - 1) % len;
          const relMult = isReleasing ? 0.65 : 1.0;

          const strokeRingPass = (count) => {
            ctx.beginPath();
            let idx = newestIdx;
            const p0 = tr[idx];
            ctx.moveTo(p0.x, p0.y);
            for (let t = 1; t < count; t++) {
              idx = idx === 0 ? len - 1 : idx - 1;
              const pt = tr[idx];
              ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();
          };

          // Layer 1: full-length ultra-soft outer tail
          ctx.strokeStyle = '#ff2e88';
          ctx.globalAlpha = 0.11 * relMult;
          ctx.lineWidth = 6.8;
          strokeRingPass(len);

          // Layer 2: 80% smooth blend shoulder
          ctx.globalAlpha = 0.16 * relMult;
          ctx.lineWidth = 5.4;
          strokeRingPass(Math.max(2, Math.floor(len * 0.80)));

          // Layer 3: 58% vivid magenta ribbon
          ctx.globalAlpha = 0.28 * relMult;
          ctx.lineWidth = 4.0;
          strokeRingPass(Math.max(2, Math.floor(len * 0.58)));

          // Layer 4: 38% hot pink core
          ctx.strokeStyle = '#f472b6';
          ctx.globalAlpha = 0.46 * relMult;
          ctx.lineWidth = 2.5;
          strokeRingPass(Math.max(2, Math.floor(len * 0.38)));

          // Layer 5: front 22% blazing white-pink filament
          ctx.strokeStyle = '#fff1f2';
          ctx.globalAlpha = 0.82 * relMult;
          ctx.lineWidth = 1.4;
          strokeRingPass(Math.max(2, Math.floor(len * 0.22)));
        }
        ctx.globalAlpha = 1;
        drawGlow(h.x, h.y, h.r * 2.25, h.color, isReleasing ? 0.48 : 0.85);
      } else {
        drawGlow(h.x, h.y, h.r * 1.95, h.color, h.exiting ? 0.36 : 0.72);
      }
    }
    ctx.restore();

    // Pass 2 — crisp hazard silhouettes
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      ctx.save();
      ctx.translate(h.x, h.y);

      if (h.type === 'splitter') {
        const fuseRatio = Math.max(0, h.fuse / h.maxFuse);
        // Unrotated fuse ring drawn before rotating star body (avoids nested save/restore + reverse rotate)
        ctx.strokeStyle = fuseRatio < 0.35 ? '#fb7185' : '#c084fc';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, h.r + 7 + fuseRatio * 14, -Math.PI / 2, -Math.PI / 2 + TWO_PI * (1 - fuseRatio));
        ctx.stroke();

        ctx.rotate(h.rot);
        ctx.fillStyle = '#2e1065';
        ctx.strokeStyle = fuseRatio < 0.35 ? '#fda4af' : '#e879f9';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        const hr = h.r;
        for (let k = 0; k < 8; k++) {
          const u = SPLITTER_STAR_UNIT[k];
          const px = u.x * hr;
          const py = u.y * hr;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = fuseRatio < 0.35 ? '#ffffff' : '#f0abfc';
        ctx.beginPath();
        ctx.arc(0, 0, 4.8, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
        continue;
      }

      ctx.rotate(h.rot);

      if (h.type === 'bolt') {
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
      } else if (h.type === 'slingshot') {
        const isReleasing = h.orbitPhase === 'release';
        if (isReleasing) {
          ctx.globalAlpha = 0.78;
        }
        // Hypersonic crescent-spear orbital warhead oriented along velocity (+X)
        ctx.fillStyle = '#3b0724';
        ctx.strokeStyle = isReleasing ? '#f472b6' : '#ff2e88';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(h.r * 1.85, 0);
        ctx.lineTo(-h.r * 0.85, h.r * 1.02);
        ctx.lineTo(-h.r * 0.35, 0);
        ctx.lineTo(-h.r * 0.85, -h.r * 1.02);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Blazing plasma spear core
        ctx.fillStyle = isReleasing ? '#fbcfe8' : '#fff1f2';
        ctx.beginPath();
        ctx.ellipse(h.r * 0.32, 0, h.r * 0.52, h.r * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.type === 'seeker') {
        if (h.exiting) {
          ctx.globalAlpha = 0.62;
        }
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

        ctx.fillStyle = h.exiting ? '#94a3b8' : '#fda4af';
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#6c1031';
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let k = 0; k < h.verts.length; k++) {
          const v = h.verts[k];
          const vx = v.x !== undefined ? v.x : Math.cos(v.ang) * v.dist;
          const vy = v.y !== undefined ? v.y : Math.sin(v.ang) * v.dist;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dark inner core facet for depth (replaces per-meteor RadialGradient allocation)
        ctx.fillStyle = '#280614';
        ctx.beginPath();
        ctx.arc(0, 0, h.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  // Pointer Offset Convergence Guide (steady even during invuln blink)
  if (typeof drawPointerOffsetGuide === 'function') {
    drawPointerOffsetGuide();
  }

  // Player
  drawPlayer();

  // Shockwaves
  if (shockwaves.length > 0) {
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
  }

  // Particles (fast fillRect for tiny embers + cached crisp disc sprite blit for larger particles)
  if (particles.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    let lastParticleColor = '';
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      const pr = p.size * alpha;
      if (pr <= 0.2) continue;
      ctx.globalAlpha = alpha;
      const d = pr * 2;
      if (pr < 2.0) {
        if (p.color !== lastParticleColor) {
          lastParticleColor = p.color;
          ctx.fillStyle = lastParticleColor;
        }
        ctx.fillRect(p.x - pr, p.y - pr, d, d);
      } else {
        ctx.drawImage(getDotSprite(p.color), p.x - pr, p.y - pr, d, d);
      }
    }
    ctx.restore();
  }

  // Floating Score Popups (pre-cached font string + dirty check to avoid CSS font re-parsing)
  if (floatTexts.length > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(4, 6, 20, 0.78)';
    let lastFont = '';
    for (let i = 0; i < floatTexts.length; i++) {
      const ft = floatTexts[i];
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      const f = ft.font || `800 ${ft.size}px Inter, sans-serif`;
      if (f !== lastFont) {
        lastFont = f;
        ctx.font = lastFont;
      }
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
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
