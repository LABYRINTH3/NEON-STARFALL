/* NEON STARFALL | js/game/hud.js | Dirty-checked HUD refresh: updateHUD() */

const hudCache = {
  score: -1,
  combo: -1,
  wave: -1,
  xpHalfPct: -1,
  shields: -1,
  maxShields: -1,
  novaPct: -1,
  novaReady: null
};

function resetHudCache() {
  hudCache.score = -1;
  hudCache.combo = -1;
  hudCache.wave = -1;
  hudCache.xpHalfPct = -1;
  hudCache.shields = -1;
  hudCache.maxShields = -1;
  hudCache.novaPct = -1;
  hudCache.novaReady = null;
}

function updateHUD() {
  const scoreInt = Math.floor(score);
  if (scoreInt !== hudCache.score) {
    hudCache.score = scoreInt;
    hudScore.textContent = scoreInt.toLocaleString();
  }

  if (combo !== hudCache.combo) {
    hudCache.combo = combo;
    hudCombo.textContent = `x${combo}`;
  }

  if (wave !== hudCache.wave) {
    hudCache.wave = wave;
    hudWave.textContent = String(wave);
  }

  const xpHalfPct = Math.round(Math.min(100, Math.max(0, (xp / Math.max(1, xpToNext)) * 100)) * 2);
  if (xpHalfPct !== hudCache.xpHalfPct) {
    hudCache.xpHalfPct = xpHalfPct;
    hudXpBar.style.width = `${xpHalfPct * 0.5}%`;
  }

  if (shields !== hudCache.shields || maxShields !== hudCache.maxShields) {
    hudCache.shields = shields;
    hudCache.maxShields = maxShields;
    const pips = hudShields.children;
    for (let i = 0; i < pips.length; i++) {
      pips[i].classList.toggle('active', i < shields);
    }
  }

  const pct = Math.min(100, Math.floor(novaCharge));
  if (pct !== hudCache.novaPct) {
    hudCache.novaPct = pct;
    novaBar.style.width = `${pct}%`;
    const isReady = pct >= 100;
    if (isReady) {
      if (hudCache.novaReady !== true) {
        hudCache.novaReady = true;
        novaStatus.textContent = 'READY!';
        novaStatus.classList.add('ready');
        if (novaPanel && novaPanel.classList) novaPanel.classList.add('ready');
        btnNova.classList.add('ready');
      }
    } else {
      novaStatus.textContent = `${pct}%`;
      if (hudCache.novaReady !== false) {
        hudCache.novaReady = false;
        novaStatus.classList.remove('ready');
        if (novaPanel && novaPanel.classList) novaPanel.classList.remove('ready');
        btnNova.classList.remove('ready');
      }
    }
  }

  updateOwnedAugmentsStatus();
}
