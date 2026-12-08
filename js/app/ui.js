/* NEON STARFALL | js/app/ui.js | UI button listeners */

// UI Button Listeners
btnStart.addEventListener('click', startGame);
btnRestart.addEventListener('click', startGame);
btnPauseRestart.addEventListener('click', startGame);
btnResume.addEventListener('click', resumeGame);

btnToTitle.addEventListener('click', () => {
  initAudio();
  sfxClick();
  stopBgm();
  closeRankingModal();
  state = 'start';
  overlayGameover.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayStart.classList.remove('hidden');
  refreshVisitStats(false);
});

btnPause.addEventListener('click', () => {
  if (state === 'playing') pauseGame();
  else if (state === 'paused') resumeGame();
});

btnNova.addEventListener('click', () => {
  triggerNova();
});

btnMute.addEventListener('click', () => {
  initAudio();
  isMuted = !isMuted;
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.85, audioCtx.currentTime, 0.03);
  }
  if (isMuted) {
    stopBgm();
  } else {
    sfxClick();
    if (state === 'playing') startBgm();
  }
  iconSoundOn.style.display = isMuted ? 'none' : 'block';
  iconSoundOff.style.display = isMuted ? 'block' : 'none';
});

modeNormalBtn.addEventListener('click', () => {
  initAudio();
  sfxClick();
  difficulty = 'normal';
  bestScore = loadBest(difficulty);
  modeNormalBtn.classList.add('active');
  modeHardBtn.classList.remove('active');
});

modeHardBtn.addEventListener('click', () => {
  initAudio();
  sfxClick();
  difficulty = 'hard';
  bestScore = loadBest(difficulty);
  modeHardBtn.classList.add('active');
  modeNormalBtn.classList.remove('active');
});

// Nickname Input Listeners
nicknameInput.addEventListener('input', () => {
  updateNicknameCounter();
  if (nicknameField.classList.contains('invalid') && sanitizeNickname(nicknameInput.value)) {
    clearNicknameError();
  }
});

nicknameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    startGame();
  }
});

// Ranking Modal Listeners
btnOpenRanking.addEventListener('click', () => {
  initAudio();
  sfxClick();
  openRankingModal(difficulty);
});

btnGameoverRanking.addEventListener('click', () => {
  initAudio();
  sfxClick();
  openRankingModal(difficulty);
});

btnCloseRanking.addEventListener('click', () => {
  initAudio();
  sfxClick();
  closeRankingModal();
});

overlayRanking.addEventListener('click', (e) => {
  if (e.target === overlayRanking) {
    closeRankingModal();
  }
});

rankTabNormal.addEventListener('click', () => {
  initAudio();
  sfxClick();
  switchRankingTab('normal');
});

rankTabHard.addEventListener('click', () => {
  initAudio();
  sfxClick();
  switchRankingTab('hard');
});

btnRefreshRanking.addEventListener('click', () => {
  initAudio();
  sfxClick();
  refreshRankingView();
});

// Home Visitor Info Tooltip Listeners
visitInfoWrap.addEventListener('mouseenter', () => {
  refreshVisitStats(false);
});

btnVisitInfo.addEventListener('click', (e) => {
  e.stopPropagation();
  const opened = visitInfoWrap.classList.toggle('open');
  if (opened) {
    refreshVisitStats(false);
  }
});

document.addEventListener('click', (e) => {
  if (visitInfoWrap.classList.contains('open') && !visitInfoWrap.contains(e.target)) {
    visitInfoWrap.classList.remove('open');
  }
});
