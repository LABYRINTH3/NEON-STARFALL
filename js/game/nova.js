/* NEON STARFALL | js/game/nova.js | Nova pulse */

function triggerNova() {
  if (state !== 'playing' || novaCharge < 100) return;
  initAudio();
  novaCharge = 0;
  sfxNova();

  const novaLv = getAug('nova_charge');
  const baseSpan = Math.max(width, height);
  const fullScreenSpan = Math.hypot(width, height) * 1.05;
  const blastRadius = novaLv === 0
    ? baseSpan * 0.33
    : novaLv === 1
      ? baseSpan * 0.52
      : novaLv === 2
        ? baseSpan * 0.76
        : fullScreenSpan;

  const isMaxNova = novaLv >= 3;
  addShockwave(player.x, player.y, blastRadius, isMaxNova ? '#e879f9' : '#c084fc', isMaxNova ? 11 : 8);
  addShockwave(player.x, player.y, blastRadius * 0.72, '#22d3ee', isMaxNova ? 7 : 5);
  spawnParticles(player.x, player.y, '#22d3ee', isMaxNova ? 48 : 30, 120, isMaxNova ? 520 : 380, 2.5, 5.5);
  spawnParticles(player.x, player.y, '#c084fc', isMaxNova ? 40 : 24, 80, isMaxNova ? 440 : 320, 2.5, 5);

  shakeIntensity = isMaxNova ? 18 : 12;
  flashColor = isMaxNova ? '#e879f9' : '#a855f7';
  flashAlpha = isMaxNova ? 0.36 : 0.24;
  player.invuln = Math.max(player.invuln, 0.85);

  let cleared = 0;
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    const dist = Math.hypot(h.x - player.x, h.y - player.y);
    if (isMaxNova || dist <= blastRadius) {
      spawnParticles(h.x, h.y, '#fb7185', 14, 60, 240, 2, 4.5);
      addShockwave(h.x, h.y, h.r * 2.6, '#f43f5e', 2.5);
      hazards.splice(i, 1);
      cleared++;
    }
  }

  // Neutralize lasers & gravity vortices within blastRadius (or entire screen at max level)
  for (let i = lasers.length - 1; i >= 0; i--) {
    const l = lasers[i];
    if (isMaxNova || distToSegment(player.x, player.y, l.x1, l.y1, l.x2, l.y2) <= blastRadius) {
      lasers.splice(i, 1);
      cleared++;
    }
  }
  for (let i = vortices.length - 1; i >= 0; i--) {
    const v = vortices[i];
    if (isMaxNova || Math.hypot(v.x - player.x, v.y - player.y) <= blastRadius) {
      spawnParticles(v.x, v.y, '#c084fc', 20, 70, 260, 2, 4.5);
      addShockwave(v.x, v.y, 90, '#c084fc', 3);
      vortices.splice(i, 1);
      cleared += 2;
    }
  }

  const bonus = cleared * 60 * combo;
  if (bonus > 0) {
    score += bonus;
    addFloatText(player.x, player.y - 34, `NOVA +${bonus}`, '#e879f9', 19);
    addXp(cleared * 6);
  } else {
    addFloatText(player.x, player.y - 34, 'NOVA PULSE!', '#67e8f9', 18);
  }
  updateHUD();
}
