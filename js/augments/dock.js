/* NEON STARFALL | js/augments/dock.js | Shield pip rebuild and the owned-augment dock in the HUD */

function rebuildShieldPips() {
  hudShields.innerHTML = '';
  for (let i = 0; i < maxShields; i++) {
    const pip = document.createElement('div');
    pip.className = i < shields ? 'shield-pip active' : 'shield-pip';
    hudShields.appendChild(pip);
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
      cdText: slot.querySelector('.hud-aug-cd-text')
    };
  }
  updateOwnedAugmentsStatus();
}

function updateOwnedAugmentsStatus() {
  // Aegis Pulse (10s cooldown)
  const aegisSlot = ownedAugSlots.aegis_pulse;
  if (aegisSlot) {
    if (aegisCooldown > 0.05) {
      aegisSlot.el.classList.add('cooling');
      aegisSlot.mask.style.height = `${Math.min(100, (aegisCooldown / 10.0) * 100)}%`;
      aegisSlot.cdText.textContent = `${Math.ceil(aegisCooldown)}s`;
      aegisSlot.el.title = `${aegisSlot.aug.name} (LV.${aegisSlot.lv}) · 재충전 중 (${aegisCooldown.toFixed(1)}초)`;
    } else {
      aegisSlot.el.classList.remove('cooling');
      aegisSlot.mask.style.height = '0%';
      aegisSlot.cdText.textContent = '';
      aegisSlot.el.title = `${aegisSlot.aug.name} (LV.${aegisSlot.lv}) · 준비 완료`;
    }
  }

  // Orbital Sentinel (3.2s cooldown per satellite)
  const orbSlot = ownedAugSlots.orbital;
  if (orbSlot) {
    const count = getAug('orbital');
    let readyCount = 0;
    let minCd = 99;
    for (let i = 0; i < count; i++) {
      if (orbitalCooldowns[i] <= 0.05) readyCount++;
      else minCd = Math.min(minCd, orbitalCooldowns[i]);
    }
    if (readyCount === 0) {
      orbSlot.el.classList.add('cooling');
      orbSlot.mask.style.height = `${Math.min(100, (minCd / 3.2) * 100)}%`;
      orbSlot.cdText.textContent = `${minCd.toFixed(1)}`;
      orbSlot.el.title = `${orbSlot.aug.name} (LV.${orbSlot.lv}) · 위성 재충전 중 (${minCd.toFixed(1)}초)`;
    } else {
      orbSlot.el.classList.remove('cooling');
      orbSlot.mask.style.height = '0%';
      orbSlot.cdText.textContent = '';
      orbSlot.el.title = `${orbSlot.aug.name} (LV.${orbSlot.lv}) · 요격 준비 (${readyCount}/${count}기 가동)`;
    }
  }
}
