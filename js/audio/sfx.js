/* NEON STARFALL | js/audio/sfx.js | Sound effects */

// Musical pentatonic scale for combo chimes (A minor / C major pentatonic)
const PENTATONIC = [
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
  2093.0, 2349.32, 2637.02
];

function sfxClick() {
  playSynthVoice({ freq: 880, endFreq: 1240, duration: 0.07, type: 'sine', volume: 0.09, attack: 0.003, filterFreq: 3600 });
  playSynthVoice({ freq: 1320, duration: 0.05, type: 'triangle', volume: 0.05, attack: 0.002, filterFreq: 4200 });
}

let lastDialTickMs = 0;
let lastSfxPreviewMs = 0;

function sfxVolumePreview() {
  const now = performance.now();
  if (now - lastSfxPreviewMs < 140) return;
  lastSfxPreviewMs = now;
  const root = PENTATONIC[2];
  playSynthVoice({ freq: root, duration: 0.2, type: 'sine', volume: 0.13, attack: 0.004, filterFreq: 4800 });
  playSynthVoice({ freq: root * 1.5, duration: 0.14, type: 'triangle', volume: 0.065, attack: 0.003, detune: 4, filterFreq: 4200 });
}

function sfxDialTick(dir = 1) {
  const now = performance.now();
  if (now - lastDialTickMs < 35) return;
  lastDialTickMs = now;
  const up = dir >= 0;
  // Subtle mechanical rotary detent tick
  playNoiseBurst({
    duration: 0.022,
    volume: 0.042,
    filterType: 'bandpass',
    startFreq: up ? 3900 : 3300,
    endFreq: up ? 1900 : 1600,
    q: 3.4,
    attack: 0.001
  });
  playSynthVoice({
    freq: up ? 1260 : 1100,
    endFreq: up ? 820 : 720,
    duration: 0.036,
    type: 'triangle',
    volume: 0.046,
    attack: 0.0015,
    filterFreq: 3200
  });
}

function sfxStart() {
  const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
  notes.forEach((f, idx) => {
    playSynthVoice({
      freq: f,
      duration: 0.42,
      type: idx % 2 === 0 ? 'triangle' : 'sine',
      volume: 0.11,
      attack: 0.01,
      detune: idx * 3,
      filterFreq: 3200,
      filterEnd: 900,
      delay: idx * 0.055
    });
  });
}

function sfxWaveUp() {
  const notes = [392.0, 493.88, 587.33, 783.99];
  notes.forEach((f, idx) => {
    playSynthVoice({
      freq: f,
      duration: 0.52,
      type: 'triangle',
      volume: 0.1,
      attack: 0.015,
      filterFreq: 2800,
      filterEnd: 1000,
      delay: idx * 0.07
    });
  });
}

function sfxCollect(currentCombo, isGolden = false) {
  const idx = Math.min(PENTATONIC.length - 1, Math.max(0, currentCombo - 1));
  const root = PENTATONIC[idx];

  // Glassy bell fundamental + harmonic fifth
  playSynthVoice({ freq: root, duration: 0.24, type: 'sine', volume: 0.14, attack: 0.004, filterFreq: 5200 });
  playSynthVoice({ freq: root * 1.5, duration: 0.16, type: 'triangle', volume: 0.075, attack: 0.003, detune: 5, filterFreq: 4500 });

  if (isGolden) {
    // Sparkling golden major-9th flourish
    playSynthVoice({ freq: root * 1.25, duration: 0.28, type: 'sine', volume: 0.1, delay: 0.045, filterFreq: 5500 });
    playSynthVoice({ freq: root * 1.5, duration: 0.3, type: 'triangle', volume: 0.09, delay: 0.09, filterFreq: 5800 });
    playSynthVoice({ freq: root * 2.0, duration: 0.36, type: 'sine', volume: 0.11, delay: 0.135, filterFreq: 6400 });
  }
}

function sfxPowerup() {
  const chord = [440, 554.37, 659.25, 880, 1108.73];
  chord.forEach((f, i) => {
    playSynthVoice({
      freq: f,
      duration: 0.45,
      type: 'sine',
      volume: 0.1,
      attack: 0.012,
      detune: i % 2 === 0 ? -6 : 6,
      filterFreq: 4800,
      delay: i * 0.048
    });
  });
  playNoiseBurst({ duration: 0.32, volume: 0.055, filterType: 'highpass', startFreq: 3500, endFreq: 7500, q: 1.2 });
}

function sfxNova() {
  // Deep cinematic sub-bass drop
  playSynthVoice({ freq: 125, endFreq: 32, duration: 0.85, type: 'sine', volume: 0.32, attack: 0.008, filterFreq: 420 });
  playSynthVoice({ freq: 185, endFreq: 46, duration: 0.65, type: 'sawtooth', volume: 0.14, attack: 0.01, filterFreq: 900, filterEnd: 140 });
  // Cosmic shockwave air sweep
  playNoiseBurst({ duration: 0.78, volume: 0.2, filterType: 'bandpass', startFreq: 2600, endFreq: 180, q: 1.4, attack: 0.015 });
  // Lush resonant halo chord
  [220, 329.63, 440, 659.25].forEach((f, i) => {
    playSynthVoice({
      freq: f,
      endFreq: f * 1.015,
      duration: 0.95,
      type: 'triangle',
      volume: 0.075,
      attack: 0.05,
      detune: (i - 1.5) * 8,
      filterFreq: 3200,
      filterEnd: 600,
      delay: 0.03
    });
  });
}

function sfxHit() {
  playSynthVoice({ freq: 135, endFreq: 34, duration: 0.34, type: 'sine', volume: 0.28, attack: 0.004, filterFreq: 500 });
  playSynthVoice({ freq: 240, endFreq: 58, duration: 0.28, type: 'sawtooth', volume: 0.15, attack: 0.005, filterFreq: 1100, filterEnd: 160 });
  playNoiseBurst({ duration: 0.26, volume: 0.18, filterType: 'bandpass', startFreq: 1500, endFreq: 220, q: 2.2, attack: 0.004 });
}

function sfxGameOver() {
  const notes = [329.63, 293.66, 261.63, 220.0, 146.83];
  notes.forEach((f, i) => {
    playSynthVoice({
      freq: f,
      endFreq: f * 0.96,
      duration: 0.68,
      type: 'sawtooth',
      volume: 0.095,
      attack: 0.02,
      detune: (i % 2 === 0 ? -8 : 8),
      filterFreq: 1600,
      filterEnd: 180,
      delay: i * 0.11
    });
  });
  playSynthVoice({ freq: 92, endFreq: 34, duration: 1.15, type: 'sine', volume: 0.24, attack: 0.02, filterFreq: 280, delay: 0.12 });
}

function sfxLaserCharge() {
  playSynthVoice({ freq: 340, endFreq: 980, duration: 0.45, type: 'sine', volume: 0.085, attack: 0.04, filterFreq: 2400 });
  playSynthVoice({ freq: 680, endFreq: 1360, duration: 0.35, type: 'triangle', volume: 0.05, attack: 0.03, delay: 0.12, filterFreq: 3200 });
}

function sfxLaserFire() {
  playSynthVoice({ freq: 1180, endFreq: 160, duration: 0.42, type: 'sawtooth', volume: 0.14, attack: 0.004, filterFreq: 4200, filterEnd: 420 });
  playNoiseBurst({ duration: 0.38, volume: 0.16, filterType: 'bandpass', startFreq: 3200, endFreq: 520, q: 1.6, attack: 0.005 });
  playSynthVoice({ freq: 110, endFreq: 42, duration: 0.35, type: 'sine', volume: 0.2, attack: 0.005, filterFreq: 320 });
}

function sfxSplit() {
  playSynthVoice({ freq: 520, endFreq: 140, duration: 0.24, type: 'triangle', volume: 0.14, attack: 0.004, filterFreq: 2800 });
  playNoiseBurst({ duration: 0.22, volume: 0.11, filterType: 'highpass', startFreq: 1800, endFreq: 450, q: 1.4, attack: 0.004 });
}

function sfxVortex() {
  playSynthVoice({ freq: 72, endFreq: 145, duration: 0.72, type: 'sine', volume: 0.16, attack: 0.12, filterFreq: 420 });
  playSynthVoice({ freq: 144, endFreq: 216, duration: 0.65, type: 'triangle', volume: 0.075, attack: 0.14, detune: -9, filterFreq: 900 });
}

function sfxSlingshot() {
  // Sleek hypersonic Doppler swoop for orbital slingshot missile launch
  playSynthVoice({ freq: 290, endFreq: 860, duration: 0.24, type: 'triangle', volume: 0.08, attack: 0.015, filterFreq: 2800, filterEnd: 4600 });
  playSynthVoice({ freq: 860, endFreq: 340, duration: 0.32, type: 'sine', volume: 0.085, attack: 0.01, delay: 0.2, filterFreq: 3800, filterEnd: 900 });
  playNoiseBurst({ duration: 0.34, volume: 0.07, filterType: 'bandpass', startFreq: 1100, endFreq: 3400, q: 2.2, attack: 0.02 });
}
