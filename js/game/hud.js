/* NEON STARFALL | js/game/hud.js | HUD refresh: updateHUD() */

function updateHUD() {
  hudScore.textContent = Math.floor(score).toLocaleString();
  hudCombo.textContent = `x${combo}`;
  hudWave.textContent = String(wave);
  const xpPct = Math.min(100, Math.max(0, (xp / Math.max(1, xpToNext)) * 100));
  hudXpBar.style.width = `${xpPct}%`;

  const pips = hudShields.children;
  for (let i = 0; i < pips.length; i++) {
    if (i < shields) {
      pips[i].classList.add('active');
    } else {
      pips[i].classList.remove('active');
    }
  }

  const pct = Math.min(100, Math.floor(novaCharge));
  novaBar.style.width = `${pct}%`;
  if (pct >= 100) {
    novaStatus.textContent = 'READY!';
    novaStatus.classList.add('ready');
    btnNova.classList.add('ready');
  } else {
    novaStatus.textContent = `${pct}%`;
    novaStatus.classList.remove('ready');
    btnNova.classList.remove('ready');
  }

  updateOwnedAugmentsStatus();
}
