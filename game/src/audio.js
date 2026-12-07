// Procedural WebAudio synthesizer: sea wind bed, original music-box loop, and action SFX.

const MELODY_DUSK_HZ = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63];
const MELODY_DAWN_HZ = [293.66, 369.99, 440.0, 587.33, 523.25, 440.0, 369.99, 440.0];

/** Create the WebAudio synthesizer engine; safe when audio is locked or unavailable. */
export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let windGain = null;
  let muted = false;
  let mood = 'dusk';
  let stepIdx = 0;
  let musicTimer = null;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.48;
      masterGain.connect(ctx.destination);
      startWindBed();
      startMusicBoxLoop();
      return ctx;
    } catch {
      return null;
    }
  }

  function startWindBed() {
    if (!ctx || !masterGain) return;
    try {
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 2.5;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 1.4;

      windGain = ctx.createGain();
      windGain.gain.value = 0.09;

      source.connect(filter);
      filter.connect(windGain);
      windGain.connect(masterGain);
      source.start();
    } catch {
      // Ignore audio startup failures in restricted environments
    }
  }

  function startMusicBoxLoop() {
    if (musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (!ctx || ctx.state !== 'running' || muted) return;
      const notes = mood === 'dawn' ? MELODY_DAWN_HZ : MELODY_DUSK_HZ;
      const freq = notes[stepIdx % notes.length];
      stepIdx += 1;
      playBellTone(freq, 0.075, 0.95);
      if (stepIdx % 4 === 1) {
        playBellTone(freq * 0.5, 0.055, 1.3);
      }
    }, 640);
  }

  function playBellTone(freq, volume, duration) {
    if (!ctx || !masterGain || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.03);
    overtone.stop(now + duration + 0.03);
  }

  function unlock() {
    const c = ensureContext();
    if (c && c.state === 'suspended') {
      c.resume().catch(() => {});
    }
  }

  function toggleMute() {
    muted = !muted;
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(muted ? 0 : 0.48, ctx.currentTime);
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function setSceneMood(nextMood) {
    mood = nextMood;
    if (windGain && ctx) {
      const target = nextMood === 'storm' ? 0.14 : nextMood === 'dawn' ? 0.04 : 0.08;
      windGain.gain.setTargetAtTime(target, ctx.currentTime, 0.35);
    }
  }

  function playStep(surface = 'wood') {
    if (!ctx || !masterGain || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = 0.94 + Math.random() * 0.12;
    osc.type = surface === 'iron' ? 'triangle' : 'sine';
    const base = surface === 'iron' ? 190 : 125;
    osc.frequency.setValueAtTime(base * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.07);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playPickup() {
    unlock();
    playBellTone(523.25, 0.12, 0.25);
    window.setTimeout(() => playBellTone(659.25, 0.13, 0.35), 85);
  }

  function playMeow(annoyed = false) {
    unlock();
    if (!ctx || !masterGain || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    if (annoyed) {
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);
    } else {
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(690, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(510, now + 0.24);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  function playPurr() {
    unlock();
    if (!ctx || !masterGain || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(64, now);
    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(18, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.68);
    lfo.stop(now + 0.68);
  }

  function playOilPour() {
    unlock();
    if (!ctx || !masterGain || muted) return;
    for (let i = 0; i < 4; i++) {
      window.setTimeout(() => {
        playBellTone(220 + i * 42, 0.11, 0.18);
      }, i * 75);
    }
  }

  function playFlintStrike(dryOnly = false) {
    unlock();
    if (!ctx || !masterGain || muted) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(hp);
    hp.connect(g);
    g.connect(masterGain);
    src.start(now);

    if (!dryOnly) {
      playBellTone(1180, 0.09, 0.15);
    }
  }

  function playFlameCatch() {
    unlock();
    if (!ctx || !masterGain || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.45);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 540;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(lp);
    lp.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.95);

    // Warm D-major beacon fanfare
    const chord = [293.66, 369.99, 440.0, 587.33];
    chord.forEach((hz, idx) => {
      window.setTimeout(() => playBellTone(hz, 0.14, 1.3), 160 + idx * 90);
    });
  }

  function playUiTick() {
    unlock();
    playBellTone(520, 0.05, 0.07);
  }

  return {
    unlock,
    toggleMute,
    isMuted,
    setSceneMood,
    playStep,
    playPickup,
    playMeow,
    playPurr,
    playOilPour,
    playFlintStrike,
    playFlameCatch,
    playUiTick,
  };
}
