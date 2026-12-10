/* NEON STARFALL | js/augments/levelup.js | Level-up draft: triggerLevelUp(), selectAugment(), addXp() */

function renderAugmentDescHtml(aug, mobile = false) {
  const lines = mobile && Array.isArray(aug.mobileDescLines)
    ? aug.mobileDescLines
    : (Array.isArray(aug.descLines) ? aug.descLines : [aug.desc || '']);
  const note = mobile ? aug.mobileDescNote : aug.descNote;
  let html = lines.map((line) => `<span class="aug-desc-line">${line}</span>`).join('');
  if (note) {
    html += `<span class="aug-desc-note">${note}</span>`;
  }
  return html;
}

function triggerLevelUp() {
  wave += 1;
  xp = Math.max(0, xp - xpToNext);
  xpToNext = getXpToNext(wave);
  levelupResumeTimer = 0;
  pendingAugmentToast = null;
  if (typeof resetTouchTapState === 'function') resetTouchTapState();
  if (typeof clearPointerOffset === 'function') clearPointerOffset();
  if (typeof pointer !== 'undefined') pointer.active = false;
  state = 'levelup';
  if (typeof blurActiveElement === 'function') blurActiveElement();
  sfxWaveUp();

  lvupTitle.textContent = `LEVEL ${wave} 도달`;

  // Filter augments that haven't reached maxLv yet
  let pool = AUGMENTS.filter((a) => getAug(a.id) < a.maxLv);
  if (pool.length === 0) {
    pool = [{
      id: 'overcharge_bonus',
      cat: 'MASTER',
      accent: '#fbbf24',
      accentSoft: 'rgba(251, 191, 36, 0.16)',
      accentGlow: 'rgba(251, 191, 36, 0.35)',
      maxLv: 99,
      name: '오버차지 보너스',
      descLines: ['모든 증강 최대치 달성', '즉시 +1,500점 획득', '노바 게이지 100% 충전'],
      mobileDescLines: ['보너스 점수 획득 · 노바 즉시 충전'],
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9 12 2"/></svg>'
    }];
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  currentAugmentChoices = pool.slice(0, Math.min(3, pool.length));

  augmentGrid.innerHTML = '';
  currentAugmentChoices.forEach((aug, idx) => {
    const curLv = getAug(aug.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aug-btn';
    btn.style.setProperty('--accent', aug.accent);
    btn.style.setProperty('--accent-soft', aug.accentSoft);
    btn.style.setProperty('--accent-glow', aug.accentGlow);

    let pipsHtml = '';
    const totalPips = Math.min(3, aug.maxLv);
    for (let p = 0; p < totalPips; p++) {
      if (p < curLv) pipsHtml += '<span class="aug-pip filled"></span>';
      else if (p === curLv) pipsHtml += '<span class="aug-pip next"></span>';
      else pipsHtml += '<span class="aug-pip"></span>';
    }

    const lvLabel = aug.id === 'overcharge_bonus' ? 'BONUS' : `LV.${curLv + 1}/${aug.maxLv}`;
    const desktopLvLabel = aug.id === 'overcharge_bonus' ? 'BONUS' : `LV.${curLv + 1} / ${aug.maxLv}`;

    btn.innerHTML = `
            <div class="aug-meta-row">
              <span class="aug-cat">${aug.cat}</span>
              <span class="aug-key">KEY ${idx + 1}</span>
            </div>
            <div class="aug-emblem">${aug.svg}</div>
            <div class="aug-body">
              <div class="aug-name-row">
                <div class="aug-name">${aug.name}</div>
                <span class="aug-lv-inline">${lvLabel}</span>
              </div>
              <div class="aug-desc aug-desc-desktop">${renderAugmentDescHtml(aug, false)}</div>
              <div class="aug-desc aug-desc-mobile">${renderAugmentDescHtml(aug, true)}</div>
            </div>
            <div class="aug-footer">
              <div class="aug-pips">${pipsHtml}</div>
              <span class="aug-lv-text">${desktopLvLabel}</span>
            </div>
          `;
    btn.addEventListener('click', () => selectAugment(idx));
    augmentGrid.appendChild(btn);
  });

  overlayLevelup.classList.remove('hidden');
  updateHUD();
}

function selectAugment(idx) {
  if (state !== 'levelup' || !currentAugmentChoices[idx]) return;
  const aug = currentAugmentChoices[idx];
  initAudio();
  sfxPowerup();

  if (aug.id === 'overcharge_bonus') {
    score += 1500;
    novaCharge = 100;
  } else {
    augmentStacks[aug.id] = Math.min(aug.maxLv, (augmentStacks[aug.id] || 0) + 1);
    if (aug.id === 'shield_up') {
      maxShields = Math.min(5, maxShields + 1);
      shields = Math.min(maxShields, shields + 1);
      rebuildShieldPips();
    }
  }

  if (augmentGrid && augmentGrid.children) {
    for (let i = 0; i < augmentGrid.children.length; i++) {
      const cardEl = augmentGrid.children[i];
      if (cardEl && cardEl.classList) {
        cardEl.classList.toggle('is-picked', i === idx);
        cardEl.classList.toggle('is-dimmed', i !== idx);
      }
    }
  }

  overlayLevelup.classList.add('hidden');
  if (typeof blurActiveElement === 'function') blurActiveElement();
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  levelupResumeTimer = reducedMotion ? 0.12 : 0.52;
  pendingAugmentToast = {
    accent: aug.accent || '#34d399',
    lvTag: aug.id === 'overcharge_bonus' ? 'OVERCHARGE!' : `${aug.name} LV.${getAug(aug.id)}`
  };
  state = 'levelup_closing';
  rebuildOwnedAugmentsHUD();
  updateHUD();
}

function finishLevelUpClose() {
  if (state !== 'levelup_closing') return;
  levelupResumeTimer = 0;
  state = 'playing';
  lastTime = performance.now();
  if (typeof resetTouchTapState === 'function') resetTouchTapState();
  if (typeof armPointerResumeOffset === 'function') armPointerResumeOffset(true);
  if (typeof syncBgmPlayback === 'function') syncBgmPlayback();
  if (pendingAugmentToast) {
    addShockwave(player.x, player.y, 150, pendingAugmentToast.accent, 4);
    addFloatText(player.x, player.y - 34, pendingAugmentToast.lvTag, pendingAugmentToast.accent, 17);
    pendingAugmentToast = null;
  }
}

function addXp(amount) {
  const mult = 1 + getAug('golden_luck') * 0.15;
  xp += amount * mult;
  if (xp >= xpToNext && state === 'playing') {
    triggerLevelUp();
  }
}
