/* NEON STARFALL | js/audio/engine.js | Web Audio engine: audio graph setup, synth voice, noise burst */

// Studio-Grade Procedural Web Audio Engine (Reverb + Compressor + Synthwave BGM + Layered SFX)
let audioCtx = null;
let masterGain = null;
let sfxBus = null;
let reverbNode = null;
let reverbSend = null;
let bgmGain = null;
let noiseBuffer = null;
let isMuted = false;
let bgmIntervalId = null;
let bgmStep = 0;

function createImpulseResponse(ctx, duration = 1.9, decay = 2.8) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * duration);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      const white = Math.random() * 2 - 1;
      // Warm low-pass damping in the reverb tail
      lp = lp * 0.68 + white * 0.32;
      data[i] = lp * env;
    }
  }
  return impulse;
}

function createNoiseBuffer(ctx, duration = 1.5) {
  const length = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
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
    masterGain.gain.setValueAtTime(isMuted ? 0 : 0.85, audioCtx.currentTime);

    sfxBus = audioCtx.createGain();
    sfxBus.gain.setValueAtTime(0.9, audioCtx.currentTime);

    bgmGain = audioCtx.createGain();
    bgmGain.gain.setValueAtTime(0.28, audioCtx.currentTime);

    reverbNode = audioCtx.createConvolver();
    reverbNode.buffer = createImpulseResponse(audioCtx, 1.85, 2.7);

    reverbSend = audioCtx.createGain();
    reverbSend.gain.setValueAtTime(0.32, audioCtx.currentTime);

    noiseBuffer = createNoiseBuffer(audioCtx, 1.5);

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
  try {
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (detune) osc.detune.setValueAtTime(detune, t0);
    if (endFreq !== null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.Q.setValueAtTime(q, t0);
    if (filterEnd !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, filterEnd), t0 + duration);
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0006, t0 + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus || sfxBus);

    osc.onended = () => {
      try {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch (e) {
        // Ignore
      }
    };

    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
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
  if (isMuted || !audioCtx || !noiseBuffer || !sfxBus) return;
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

    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch (e) {
        // Ignore
      }
    };

    src.start(t0);
    src.stop(t0 + duration + 0.04);
  } catch (e) {
    // Safe ignore
  }
}
