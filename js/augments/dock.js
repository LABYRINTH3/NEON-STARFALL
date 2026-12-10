/* NEON STARFALL | js/augments/dock.js | Shield pip rebuild and dirty-checked owned-augment dock in the HUD */

function rebuildShieldPips() {
  hudShields.innerHTML = '';
  for (let i = 0; i < maxShields; i++) {
    const pip = document.createElement('div');
    pip.className = i < shields ? 'shield-pip active' : 'shield-pip';
    hudShields.appendChild(pip);
  }
  if (typeof resetHudCache === 'function') {
    hudCache.shields = -1;
    hudCache.maxShields = -1;
  }
}

let ownedAugSlots = {};

function rebuildOwnedAugmentsHUD() {
  hudAugments.innerHTML = '';
  ownedAugSlots = {};
  for (let i = 0; i < AUGMENTS.length; i++) {
    const aug = AUGMENTS[i];
    const lv = getAug(aug.id);
    if (lv <= 0) continue;

    const slot = document.createElement('div');
    slot.className = 'hud-aug-slot';
    slot.style.setProperty('--accent', aug.accent);
    slot.style.setProperty('--accent-soft', aug.accentSoft);
    slot.title = `${aug.name} (LV.${lv}/${aug.maxLv}) · 준비 완료`;
    slot.innerHTML = `
            ${aug.svg}
            <div class="hud-aug-cd-mask"></div>
            <span class="hud-aug-cd-text"></span>
            <span class="hud-aug-dot"></span>
            <span class="hud-aug-lv">${lv}</span>
          `;
    hudAugments.appendChild(slot);
    ownedAugSlots[aug.id] = {
      aug,
      lv,
      el: slot,
      mask: slot.querySelector('.hud-aug-cd-mask'),
      cdText: slot.querySelector('.hud-aug-cd-text'),
      lastCooling: null,
      lastMaskPct: -1,
      lastLabel: ''
    };
  }
  updateOwnedAugmentsStatus();
}

function updateOwnedAugmentsStatus() {
  // Aegis Pulse (10s cooldown) — only mutate DOM when visual state changes
  const aegisSlot = ownedAugSlots.aegis_pulse;
  if (aegisSlot) {
    const cooling = aegisCooldown > 0.05;
    if (cooling) {
      const pct = Math.min(100, Math.round((aegisCooldown / 10.0) * 100));
      const label = `${Math.ceil(aegisCooldown)}s`;
      if (aegisSlot.lastCooling !== true) {
        aegisSlot.lastCooling = true;
        aegisSlot.el.classList.add('cooling');
      }
      if (pct !== aegisSlot.lastMaskPct) {
        aegisSlot.lastMaskPct = pct;
        aegisSlot.mask.style.transform = `scaleY(${(pct * 0.01).toFixed(2)})`;
      }
      if (label !== aegisSlot.lastLabel) {
        aegisSlot.lastLabel = label;
        aegisSlot.cdText.textContent = label;
        aegisSlot.el.title = `${aegisSlot.aug.name} (LV.${aegisSlot.lv}) · 재충전 중 (${aegisCooldown.toFixed(1)}초)`;
      }
    } else if (aegisSlot.lastCooling !== false) {
      aegisSlot.lastCooling = false;
      aegisSlot.lastMaskPct = 0;
      aegisSlot.lastLabel = '';
      aegisSlot.el.classList.remove('cooling');
      aegisSlot.mask.style.transform = 'scaleY(0)';
      aegisSlot.cdText.textContent = '';
      aegisSlot.el.title = `${aegisSlot.aug.name} (LV.${aegisSlot.lv}) · 준비 완료`;
    }
  }

  // Orbital Sentinel (3.2s cooldown per satellite) — only mutate DOM when visual state changes
  const orbSlot = ownedAugSlots.orbital;
  if (orbSlot) {
    const count = getAug('orbital');
    let readyCount = 0;
    let minCd = 99;
    for (let i = 0; i < count; i++) {
      if (orbitalCooldowns[i] <= 0.05) readyCount++;
      else minCd = Math.min(minCd, orbitalCooldowns[i]);
    }
    const cooling = readyCount === 0;
    if (cooling) {
      const pct = Math.min(100, Math.round((minCd / 3.2) * 100));
      const label = minCd.toFixed(1);
      if (orbSlot.lastCooling !== true) {
        orbSlot.lastCooling = true;
        orbSlot.el.classList.add('cooling');
      }
      if (pct !== orbSlot.lastMaskPct) {
        orbSlot.lastMaskPct = pct;
        orbSlot.mask.style.transform = `scaleY(${(pct * 0.01).toFixed(2)})`;
      }
      if (label !== orbSlot.lastLabel) {
        orbSlot.lastLabel = label;
        orbSlot.cdText.textContent = label;
        orbSlot.el.title = `${orbSlot.aug.name} (LV.${orbSlot.lv}) · 위성 재충전 중 (${label}초)`;
      }
    } else {
      const readyKey = `r:${readyCount}`;
      if (orbSlot.lastCooling !== false) {
        orbSlot.lastCooling = false;
        orbSlot.lastMaskPct = 0;
        orbSlot.el.classList.remove('cooling');
        orbSlot.mask.style.transform = 'scaleY(0)';
        orbSlot.cdText.textContent = '';
      }
      if (orbSlot.lastLabel !== readyKey) {
        orbSlot.lastLabel = readyKey;
        orbSlot.el.title = `${orbSlot.aug.name} (LV.${orbSlot.lv}) · 요격 준비 (${readyCount}/${count}기 가동)`;
      }
    }
  }
}
