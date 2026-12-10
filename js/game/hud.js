/* NEON STARFALL | js/game/hud.js | Dirty-checked GPU-composited HUD refresh: updateHUD() */

function formatScoreInt(n) {
  if (n < 1000) return String(n);
  const s = String(n);
  let out = '';
  let rem = s.length % 3;
  if (rem === 0) rem = 3;
  out = s.slice(0, rem);
  for (let i = rem; i < s.length; i += 3) {
    out += ',' + s.slice(i, i + 3);
  }
  return out;
}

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
    hudScore.textContent = formatScoreInt(scoreInt);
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
    hudXpBar.style.transform = `scaleX(${(xpHalfPct * 0.005).toFixed(3)})`;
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
    novaBar.style.transform = `scaleX(${(pct * 0.01).toFixed(2)})`;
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
