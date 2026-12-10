/* NEON STARFALL | js/audio/bgm.js | Synthwave BGM sequencer */

// Cosmic Synthwave BGM Engine (Am9 -> Fmaj7 -> Cmaj7 -> G6)
const BGM_CHORDS = [
  { bass: 110.0, arp: [220.0, 261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 261.63] },
  { bass: 87.31, arp: [174.61, 220.0, 261.63, 329.63, 440.0, 329.63, 261.63, 220.0] },
  { bass: 130.81, arp: [261.63, 329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63] },
  { bass: 98.0, arp: [196.0, 246.94, 293.66, 329.63, 392.0, 329.63, 293.66, 246.94] }
];

function stopBgm() {
  if (bgmIntervalId !== null) {
    clearInterval(bgmIntervalId);
    bgmIntervalId = null;
  }
}

function startBgm(resetStep = true) {
  stopBgm();
  if (resetStep) bgmStep = 0;
  if (!audioCtx || isMuted || !isBgmAudible()) return;
  bgmIntervalId = setInterval(() => {
    if (isMuted || !isBgmAudible() || state !== 'playing' || !audioCtx || !bgmGain) return;
    const bar = Math.floor(bgmStep / 8) % BGM_CHORDS.length;
    const stepInBar = bgmStep % 8;
    const chord = BGM_CHORDS[bar];

    // Shimmering glassy arpeggio pluck
    const arpNote = chord.arp[stepInBar] * (overdriveTimer > 0 ? 2 : 1);
    playSynthVoice({
      freq: arpNote,
      duration: 0.28,
      type: 'triangle',
      volume: 0.11,
      attack: 0.008,
      filterFreq: overdriveTimer > 0 ? 3400 : 2100,
      filterEnd: 620,
      bus: bgmGain
    });

    // Warm sub-bass pulse on beats 0 & 4
    if (stepInBar === 0 || stepInBar === 4) {
      playSynthVoice({
        freq: chord.bass,
        duration: 0.55,
        type: 'sawtooth',
        volume: 0.12,
        attack: 0.015,
        filterFreq: 380,
        filterEnd: 140,
        bus: bgmGain
      });
    }

    // Ethereal detuned pad swell on bar downbeat
    if (stepInBar === 0) {
      const padNotes = [chord.arp[0], chord.arp[2], chord.arp[3]];
      for (let i = 0; i < padNotes.length; i++) {
        playSynthVoice({
          freq: padNotes[i],
          duration: 1.45,
          type: 'sine',
          volume: 0.055,
          attack: 0.25,
          detune: i === 1 ? -7 : (i === 2 ? 7 : 0),
          filterFreq: 1400,
          bus: bgmGain
        });
      }
    }

    bgmStep++;
  }, 185);
}

function syncBgmPlayback() {
  const isPlaying = typeof state !== 'undefined' && state === 'playing';
  if (isPlaying && audioCtx && !isMuted && isBgmAudible()) {
    if (bgmIntervalId === null) {
      startBgm(false);
    }
  } else if (bgmIntervalId !== null) {
    stopBgm();
  }
}

let lastBgmPreviewMs = 0;
let bgmPreviewStep = 0;

function playBgmVolumePreview() {
  if (!audioCtx || !bgmGain || isMuted || !isBgmAudible()) return;
  const now = performance.now();
  if (now - lastBgmPreviewMs < 170) return;
  lastBgmPreviewMs = now;
  const previewNotes = [220.0, 261.63, 329.63, 392.0];
  const freq = previewNotes[bgmPreviewStep % previewNotes.length];
  bgmPreviewStep++;
  playSynthVoice({
    freq,
    duration: 0.26,
    type: 'triangle',
    volume: 0.12,
    attack: 0.008,
    filterFreq: 2200,
    filterEnd: 680,
    bus: bgmGain
  });
  playSynthVoice({
    freq: 110.0,
    duration: 0.34,
    type: 'sine',
    volume: 0.08,
    attack: 0.015,
    filterFreq: 420,
    bus: bgmGain
  });
}
