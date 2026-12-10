/* NEON STARFALL | js/audio/engine.js | Web Audio engine: audio graph setup, synth voice, noise burst */

// Studio-Grade Procedural Web Audio Engine (Reverb + Compressor + Synthwave BGM + Layered SFX)
const AUDIO_BASE_GAINS = {
  master: 0.85,
  bgm: 0.28,
  sfx: 0.9
};

const _savedAudio = typeof loadAudioSettings === 'function'
  ? loadAudioSettings()
  : { master: 100, bgm: 100, sfx: 100, masterMuted: false, bgmMuted: false, sfxMuted: false };

const audioSettings = {
  master: _savedAudio.master,
  bgm: _savedAudio.bgm,
  sfx: _savedAudio.sfx,
  masterMuted: Boolean(_savedAudio.masterMuted) || _savedAudio.master <= 0,
  bgmMuted: Boolean(_savedAudio.bgmMuted) || _savedAudio.bgm <= 0,
  sfxMuted: Boolean(_savedAudio.sfxMuted) || _savedAudio.sfx <= 0,
  lastNonZero: {
    master: _savedAudio.master > 0 ? _savedAudio.master : 100,
    bgm: _savedAudio.bgm > 0 ? _savedAudio.bgm : 100,
    sfx: _savedAudio.sfx > 0 ? _savedAudio.sfx : 100
  }
};

let audioCtx = null;
let masterGain = null;
let sfxBus = null;
let reverbNode = null;
let reverbSend = null;
let bgmGain = null;
let noiseBuffer = null;
let isMuted = audioSettings.masterMuted || audioSettings.master <= 0;
let bgmIntervalId = null;
let bgmStep = 0;
let activeAudioVoices = 0;
const MAX_AUDIO_VOICES = 28;

function volumePercentToScale(pct) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  if (clamped <= 0) return 0;
  return Math.pow(clamped / 100, 1.5);
}

function isMasterAudible() {
  return !audioSettings.masterMuted && audioSettings.master > 0;
}

function isBgmAudible() {
  return isMasterAudible() && !audioSettings.bgmMuted && audioSettings.bgm > 0;
}

function isSfxAudible() {
  return isMasterAudible() && !audioSettings.sfxMuted && audioSettings.sfx > 0;
}

function getTargetMasterGain() {
  return isMasterAudible()
    ? AUDIO_BASE_GAINS.master * volumePercentToScale(audioSettings.master)
    : 0;
}

function getTargetBgmGain() {
  return (!audioSettings.bgmMuted && audioSettings.bgm > 0)
    ? AUDIO_BASE_GAINS.bgm * volumePercentToScale(audioSettings.bgm)
    : 0;
}

function getTargetSfxGain() {
  return (!audioSettings.sfxMuted && audioSettings.sfx > 0)
    ? AUDIO_BASE_GAINS.sfx * volumePercentToScale(audioSettings.sfx)
    : 0;
}

function applyAudioGains(immediate = false) {
  isMuted = !isMasterAudible();
  if (audioCtx && masterGain && bgmGain && sfxBus) {
    const now = audioCtx.currentTime;
    const mVal = getTargetMasterGain();
    const bVal = getTargetBgmGain();
    const sVal = getTargetSfxGain();
    if (immediate) {
      masterGain.gain.setValueAtTime(mVal, now);
      bgmGain.gain.setValueAtTime(bVal, now);
      sfxBus.gain.setValueAtTime(sVal, now);
    } else {
      masterGain.gain.setTargetAtTime(mVal, now, 0.018);
      bgmGain.gain.setTargetAtTime(bVal, now, 0.018);
      sfxBus.gain.setTargetAtTime(sVal, now, 0.018);
    }
  }
  if (typeof syncBgmPlayback === 'function') {
    syncBgmPlayback();
  }
}

function setChannelVolume(channel, percent, persist = true) {
  if (channel !== 'master' && channel !== 'bgm' && channel !== 'sfx') return;
  const val = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  const muteKey = channel + 'Muted';
  audioSettings[channel] = val;
  if (val > 0) {
    audioSettings.lastNonZero[channel] = val;
    audioSettings[muteKey] = false;
  } else {
    audioSettings[muteKey] = true;
  }
  applyAudioGains(false);
  if (persist && typeof saveAudioSettings === 'function') {
    saveAudioSettings(audioSettings);
  }
}

function toggleChannelMute(channel, persist = true) {
  if (channel !== 'master' && channel !== 'bgm' && channel !== 'sfx') return false;
  const muteKey = channel + 'Muted';
  const currentlyMuted = audioSettings[muteKey] || audioSettings[channel] <= 0;
  if (currentlyMuted) {
    audioSettings[muteKey] = false;
    if (audioSettings[channel] <= 0) {
      const restored = audioSettings.lastNonZero[channel];
      audioSettings[channel] = restored > 0 ? restored : 100;
    }
  } else {
    if (audioSettings[channel] > 0) {
      audioSettings.lastNonZero[channel] = audioSettings[channel];
    }
    audioSettings[muteKey] = true;
  }
  applyAudioGains(false);
  if (persist && typeof saveAudioSettings === 'function') {
    saveAudioSettings(audioSettings);
  }
  return !audioSettings[muteKey] && audioSettings[channel] > 0;
}

function resetAudioSettings() {
  audioSettings.master = 100;
  audioSettings.bgm = 100;
  audioSettings.sfx = 100;
  audioSettings.masterMuted = false;
  audioSettings.bgmMuted = false;
  audioSettings.sfxMuted = false;
  audioSettings.lastNonZero.master = 100;
  audioSettings.lastNonZero.bgm = 100;
  audioSettings.lastNonZero.sfx = 100;
  applyAudioGains(false);
  if (typeof saveAudioSettings === 'function') {
    saveAudioSettings(audioSettings);
  }
}

function createImpulseResponse(ctx, duration = 1.85, decay = 2.7) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * duration);
  const impulse = ctx.createBuffer(2, length, rate);
  const dataL = impulse.getChannelData(0);
  const dataR = impulse.getChannelData(1);
  const invLen = 1 / Math.max(1, length);

  // Single-pass stereo reverb synthesis with 16-sample envelope interpolation & inline xorshift32 (~20x faster startup)
  let seed = 0x6d2b79f5;
  let lpL = 0;
  let lpR = 0;
  const step = 16;
  let envCur = 1;
  for (let i = 0; i < length; i += step) {
    const end = i + step < length ? i + step : length;
    const nextT = 1 - end * invLen;
    const envNext = nextT > 0 ? Math.pow(nextT, decay) : 0;
    const envDelta = (envNext - envCur) / (end - i);
    let env = envCur;
    for (let j = i; j < end; j++) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const wL = (seed | 0) * 4.656612875245797e-10;
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const wR = (seed | 0) * 4.656612875245797e-10;
      // Warm low-pass damping in the reverb tail
      lpL = lpL * 0.68 + wL * 0.32;
      lpR = lpR * 0.68 + wR * 0.32;
      dataL[j] = lpL * env;
      dataR[j] = lpR * env;
      env += envDelta;
    }
    envCur = envNext;
  }
  return impulse;
}

function createNoiseBuffer(ctx, duration = 1.0) {
  const length = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 0x243f6a88;
  for (let i = 0; i < length; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    data[i] = (seed | 0) * 4.656612875245797e-10;
  }
  return buf;
}

function initAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioCtx = new AudioContextClass();

    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, audioCtx.currentTime);
    compressor.knee.setValueAtTime(18, audioCtx.currentTime);
    compressor.ratio.setValueAtTime(4, audioCtx.currentTime);
    compressor.attack.setValueAtTime(0.004, audioCtx.currentTime);
    compressor.release.setValueAtTime(0.18, audioCtx.currentTime);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(getTargetMasterGain(), audioCtx.currentTime);

    sfxBus = audioCtx.createGain();
    sfxBus.gain.setValueAtTime(getTargetSfxGain(), audioCtx.currentTime);

    bgmGain = audioCtx.createGain();
    bgmGain.gain.setValueAtTime(getTargetBgmGain(), audioCtx.currentTime);

    reverbNode = audioCtx.createConvolver();
    reverbNode.buffer = createImpulseResponse(audioCtx, 1.85, 2.7);

    reverbSend = audioCtx.createGain();
    reverbSend.gain.setValueAtTime(0.32, audioCtx.currentTime);

    noiseBuffer = createNoiseBuffer(audioCtx, 1.0);

    // Routing: sfxBus & bgmGain -> compressor -> masterGain -> destination
    // Plus lush wet reverb bus
    sfxBus.connect(compressor);
    sfxBus.connect(reverbSend);
    bgmGain.connect(compressor);
    bgmGain.connect(reverbSend);
    reverbSend.connect(reverbNode);
    reverbNode.connect(compressor);

    compressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function playSynthVoice({
  freq = 440,
  endFreq = null,
  duration = 0.25,
  type = 'sine',
  volume = 0.14,
  attack = 0.006,
  filterFreq = 4200,
  filterEnd = null,
  q = 1.2,
  detune = 0,
  delay = 0,
  bus = null
}) {
  if (isMuted || !audioCtx || !sfxBus) return;
  const targetBus = bus || sfxBus;
  const isBgmTarget = targetBus === bgmGain;
  if (isBgmTarget ? !isBgmAudible() : !isSfxAudible()) return;
  if (activeAudioVoices >= MAX_AUDIO_VOICES && !isBgmTarget && volume < 0.18) return;
  try {
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const peakFreq = endFreq !== null ? Math.max(freq, endFreq) : freq;
    const needsFilter = !(type === 'sine' && filterEnd === null && filterFreq >= peakFreq * 2.2);
    const filter = needsFilter ? audioCtx.createBiquadFilter() : null;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (detune) osc.detune.setValueAtTime(detune, t0);
    if (endFreq !== null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }

    if (filter) {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, t0);
      filter.Q.setValueAtTime(q, t0);
      if (filterEnd !== null) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(60, filterEnd), t0 + duration);
      }
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0006, t0 + duration);

    if (filter) {
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(targetBus);

    let cleaned = false;
    osc.onended = () => {
      if (!cleaned) {
        cleaned = true;
        activeAudioVoices = Math.max(0, activeAudioVoices - 1);
      }
      try {
        osc.disconnect();
        if (filter) filter.disconnect();
        gain.disconnect();
      } catch (e) {
        // Ignore
      }
    };

    activeAudioVoices++;
    try {
      osc.start(t0);
      osc.stop(t0 + duration + 0.04);
    } catch (startErr) {
      if (!cleaned) {
        cleaned = true;
        activeAudioVoices = Math.max(0, activeAudioVoices - 1);
      }
    }
  } catch (e) {
    // Safe ignore
  }
}

function playNoiseBurst({
  duration = 0.35,
  volume = 0.16,
  filterType = 'bandpass',
  startFreq = 1200,
  endFreq = 260,
  q = 1.8,
  attack = 0.008,
  delay = 0
}) {
  if (isMuted || !isSfxAudible() || !audioCtx || !noiseBuffer || !sfxBus) return;
  if (activeAudioVoices >= MAX_AUDIO_VOICES && volume < 0.14) return;
  try {
    const t0 = audioCtx.currentTime + delay;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), t0 + duration);
    filter.Q.setValueAtTime(q, t0);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0006, t0 + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxBus);

    let cleaned = false;
    src.onended = () => {
      if (!cleaned) {
        cleaned = true;
        activeAudioVoices = Math.max(0, activeAudioVoices - 1);
      }
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch (e) {
        // Ignore
      }
    };

    activeAudioVoices++;
    try {
      src.start(t0);
      src.stop(t0 + duration + 0.04);
    } catch (startErr) {
      if (!cleaned) {
        cleaned = true;
        activeAudioVoices = Math.max(0, activeAudioVoices - 1);
      }
    }
  } catch (e) {
    // Safe ignore
  }
}
