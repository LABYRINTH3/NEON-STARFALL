/* NEON STARFALL | js/game/damage.js | Segment distance helper and player damage handling */

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const ex = px - x1;
    const ey = py - y1;
    return Math.sqrt(ex * ex + ey * ey);
  }
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const ex = px - (x1 + t * dx);
  const ey = py - (y1 + t * dy);
  return Math.sqrt(ex * ex + ey * ey);
}

function damagePlayer(label = 'SHIELD HIT!') {
  if (typeof isPlayerInvulnerable === 'function' ? isPlayerInvulnerable() : player.invuln > 0) return;
  shields -= 1;
  combo = 1;
  comboTimer = 0;

  if (shields <= 0) {
    updateHUD();
    endGame();
  } else {
    sfxHit();
    player.invuln = 1.45 + getAug('thrusters') * 0.18;
    shakeIntensity = 12;
    flashColor = '#f43f5e';
    flashAlpha = 0.3;
    spawnParticles(player.x, player.y, '#f43f5e', 24, 70, 260, 2, 4.5);
    addShockwave(player.x, player.y, 120, '#f43f5e', 4);
    addFloatText(player.x, player.y - 24, label, '#fb7185', 16);

    // Aegis Pulse augment (balanced with 10s cooldown & modest radius)
    const aegisLv = getAug('aegis_pulse');
    if (aegisLv > 0 && aegisCooldown <= 0) {
      aegisCooldown = 10.0;
      const rad = 110 + aegisLv * 40;
      const radSq = rad * rad;
      addShockwave(player.x, player.y, rad, '#f472b6', 4.5);
      for (let k = hazards.length - 1; k >= 0; k--) {
        const hk = hazards[k];
        const dx = hk.x - player.x;
        const dy = hk.y - player.y;
        if (dx * dx + dy * dy <= radSq) {
          spawnParticles(hk.x, hk.y, '#f472b6', 10, 50, 180, 2, 4);
          hazards.splice(k, 1);
        }
      }
    }
  }
}
