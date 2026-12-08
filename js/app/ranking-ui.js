/* NEON STARFALL | js/app/ranking-ui.js | Nickname validation, visitor tooltip, TOP 20 ranking modal, and game-over rank banner */

let activeRankingTab = 'normal';
let rankingReqSeq = 0;
let gameOverRankSeq = 0;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getModeLabel(mode) {
  return mode === 'hard' ? '하드코어' : '보통 모드';
}

/* ---------- Nickname Input ---------- */

function updateNicknameCounter() {
  const len = nicknameInput.value.length;
  nicknameCount.textContent = `${len}/12`;
}

function clearNicknameError() {
  nicknameField.classList.remove('invalid');
  nicknameHint.textContent = '';
}

function showNicknameError(msg) {
  nicknameField.classList.remove('invalid');
  // Force reflow so shake animation retriggers reliably
  void nicknameField.offsetWidth;
  nicknameField.classList.add('invalid');
  nicknameHint.textContent = msg;
  nicknameInput.focus();
}

function initNicknameInput() {
  if (playerNickname) {
    nicknameInput.value = playerNickname;
  }
  updateNicknameCounter();
}

function validateAndSyncNickname() {
  const raw = state === 'start' ? nicknameInput.value : (playerNickname || nicknameInput.value);
  const check = validateNicknameRules(raw);
  if (!check.ok) {
    if (state !== 'start') {
      state = 'start';
      overlayGameover.classList.add('hidden');
      overlayPause.classList.add('hidden');
      overlayStart.classList.remove('hidden');
    }
    showNicknameError(check.message);
    return false;
  }
  playerNickname = check.nickname;
  nicknameInput.value = check.nickname;
  updateNicknameCounter();
  clearNicknameError();
  saveNickname(check.nickname);
  return true;
}

/* ---------- Visitor Counter Badge (Home Top-Right) ---------- */

function renderVisitStats(stats) {
  visitTodayEl.textContent = `${stats.today.toLocaleString()}명`;
  visitTotalEl.textContent = `${stats.total.toLocaleString()}명`;

  visitStatusDot.classList.remove('live', 'local');
  if (stats.source === 'cloud') {
    visitStatusDot.classList.add('live');
    visitNoteEl.style.display = 'none';
  } else {
    visitStatusDot.classList.add('local');
    visitNoteEl.textContent = stats.source === 'local-fallback'
      ? '연결 지연 · 로컬 기록 기준'
      : '로컬 기록 기준 (DB 미연동)';
    visitNoteEl.style.display = 'block';
  }
}

async function refreshVisitStats(forceRefresh = false) {
  const stats = await recordAndFetchVisits(forceRefresh);
  renderVisitStats(stats);
}

/* ---------- Game Over Rank Banner ---------- */

function resetGameOverRankBanner(mode) {
  gameoverRankBox.classList.remove('top-rank');
  resRankMode.textContent = `${getModeLabel(mode)} 랭킹 · ${playerNickname || '익명'}`;
  resRankPill.style.display = 'none';
  resRankMain.textContent = '랭킹 집계 중...';
  resRankSub.textContent = '';
}

async function submitAndRenderGameOverRank(mode, nickname, finalScore, finalWave) {
  const seq = ++gameOverRankSeq;
  resetGameOverRankBanner(mode);

  const result = await submitScoreAndGetRank({
    mode,
    nickname,
    score: finalScore,
    wave: finalWave
  });

  // Ignore stale response if player already restarted or left gameover
  if (seq !== gameOverRankSeq || state !== 'gameover') return;

  if (result.bestScore > bestScore) {
    bestScore = result.bestScore;
    saveBest(bestScore, mode);
    resBest.textContent = bestScore.toLocaleString();
  }

  const isTop20 = result.runRank <= TOP_RANK_LIMIT;
  const bestIsTop20 = result.bestRank !== null && result.bestRank <= TOP_RANK_LIMIT;
  const modeLabel = getModeLabel(mode);
  const sourceNote = result.source === 'cloud'
    ? ''
    : (result.source === 'local-fallback' ? ' · 오프라인 로컬 집계' : ' · 로컬 기록 기준');

  resRankMode.textContent = `${modeLabel} 랭킹 · ${nickname}`;

  if (result.updatedRecord) {
    gameoverRankBox.classList.toggle('top-rank', isTop20);
    if (isTop20) {
      resRankPill.textContent = result.runRank === 1 ? '👑 1위 달성' : 'TOP 20 진입';
      resRankPill.style.display = 'inline-block';
    } else {
      resRankPill.style.display = 'none';
    }

    resRankMain.textContent = `현재 ${result.runRank}위`;

    if (isTop20) {
      const pct = Math.max(1, Math.round((result.runRank / Math.max(1, result.totalPlayers)) * 100));
      resRankSub.textContent = result.totalPlayers <= 1
        ? `첫 번째 랭킹 기록 등록 완료${sourceNote}`
        : `전체 ${result.totalPlayers.toLocaleString()}명 중 상위 ${pct}%${sourceNote}`;
    } else {
      const gap = Math.max(1, result.threshold20 - finalScore + 1);
      resRankSub.textContent = `전체 ${result.totalPlayers.toLocaleString()}명 참여 · TOP 20까지 ${gap.toLocaleString()}점 남음${sourceNote}`;
    }
  } else {
    gameoverRankBox.classList.toggle('top-rank', bestIsTop20);
    if (bestIsTop20) {
      resRankPill.textContent = `내 최고 ${result.bestRank}위`;
      resRankPill.style.display = 'inline-block';
    } else {
      resRankPill.style.display = 'none';
    }

    resRankMain.textContent = `이번 기록 ${result.runRank}위`;
    resRankSub.textContent = result.bestRank !== null
      ? `내 최고 순위 ${result.bestRank}위 (${result.bestScore.toLocaleString()}점) 유지${sourceNote}`
      : `전체 ${result.totalPlayers.toLocaleString()}명 참여${sourceNote}`;
  }
}

/* ---------- TOP 20 Ranking Modal ---------- */

function isRankingModalOpen() {
  return !overlayRanking.classList.contains('hidden');
}

function updateRankingTabsUI() {
  const isNormal = activeRankingTab === 'normal';
  rankTabNormal.classList.toggle('active', isNormal);
  rankTabNormal.setAttribute('aria-selected', String(isNormal));
  rankTabHard.classList.toggle('active', !isNormal);
  rankTabHard.setAttribute('aria-selected', String(!isNormal));
}

function renderRankingList(data) {
  rankingStatusDot.classList.remove('live', 'local');
  if (data.source === 'cloud') {
    rankingStatusDot.classList.add('live');
    rankingStatusText.textContent = `실시간 랭킹 · 전체 ${data.totalPlayers.toLocaleString()}명`;
  } else if (data.source === 'local-fallback') {
    rankingStatusDot.classList.add('local');
    rankingStatusText.textContent = `연결 지연 · 로컬 랭킹 (${data.totalPlayers.toLocaleString()}명)`;
  } else {
    rankingStatusDot.classList.add('local');
    rankingStatusText.textContent = `로컬 랭킹 · 전체 ${data.totalPlayers.toLocaleString()}명`;
  }

  if (!data.top20 || data.top20.length === 0) {
    rankingList.innerHTML = `
      <div class="ranking-empty">
        아직 ${getModeLabel(data.mode)} 기록이 없습니다<br />
        지금 출격해서 첫 번째 1위에 도전해 보세요
      </div>
    `;
  } else {
    const rowsHtml = data.top20.map((entry, idx) => {
      const rank = idx + 1;
      const isMe = Boolean(
        (data.myNormNick && entry.normNick === data.myNormNick) ||
        (data.myKey && entry.key === data.myKey)
      );
      const badgeCls = rank <= 3 ? `rank-badge rank-${rank}` : 'rank-badge';
      const rankText = rank === 1 ? '1' : String(rank);
      const rowCls = [
        'ranking-row',
        rank === 1 ? 'top-1' : '',
        isMe ? 'is-me' : ''
      ].filter(Boolean).join(' ');

      return `
        <div class="${rowCls}">
          <span class="rk-col-rank"><span class="${badgeCls}">${rankText}</span></span>
          <span class="rk-col-name">
            <span class="rk-name-wrap">
              <span class="rk-nick">${escapeHtml(entry.nickname)}</span>
              ${isMe ? '<span class="rk-me-tag">ME</span>' : ''}
            </span>
          </span>
          <span class="rk-col-lv rk-lv-val">LV.${entry.wave}</span>
          <span class="rk-col-score rk-score-val">${entry.score.toLocaleString()}</span>
        </div>
      `;
    }).join('');
    rankingList.innerHTML = rowsHtml;
  }
  rankingList.scrollTop = 0;

  if (data.myRank !== null && data.myEntry) {
    rankingMySummary.innerHTML = `
      <span>내 순위 (${escapeHtml(data.myEntry.nickname)})</span>
      <strong>${data.myRank}위 · ${data.myEntry.score.toLocaleString()}점</strong>
    `;
    rankingMySummary.style.display = 'flex';
  } else {
    rankingMySummary.style.display = 'none';
  }
}

async function refreshRankingView() {
  const seq = ++rankingReqSeq;
  const mode = activeRankingTab;
  const currentNick = sanitizeNickname(state === 'start' ? nicknameInput.value : playerNickname);

  rankingStatusText.textContent = '불러오는 중...';
  rankingList.innerHTML = '<div class="ranking-empty">랭킹 데이터를 불러오는 중...</div>';
  rankingMySummary.style.display = 'none';

  const data = await fetchTopRankings(mode, currentNick);
  if (seq !== rankingReqSeq) return;
  renderRankingList(data);
}

function openRankingModal(mode = difficulty) {
  activeRankingTab = mode === 'hard' ? 'hard' : 'normal';
  updateRankingTabsUI();
  overlayRanking.classList.remove('hidden');
  refreshRankingView();
}

function closeRankingModal() {
  overlayRanking.classList.add('hidden');
}

function switchRankingTab(mode) {
  const next = mode === 'hard' ? 'hard' : 'normal';
  if (activeRankingTab === next) return;
  activeRankingTab = next;
  updateRankingTabsUI();
  refreshRankingView();
}

function initRankingAndVisitorUI() {
  initNicknameInput();
  refreshVisitStats(false);
}
