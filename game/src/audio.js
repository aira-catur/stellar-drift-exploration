// STELLAR DRIFT — synthesized sound, no audio files.
// One job: every sound the game makes — engine hum, scan ping,
// pickup chime, relic fanfare, alarm and a slow ambient drift —
// built from WebAudio oscillators, nothing downloaded.
export function createAudioEngine() {
  const engine = {
    ctx: null,
    master: null,
    engineOsc: null,
    engineGain: null,
    musicTimer: 0,
    musicStep: 0,
    muted: false,
    started: false,
  };
  return engine;
}

// Must be called from a user gesture at least once.
export function startAudio(engine) {
  if (engine.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    engine.ctx = new Ctx();
    engine.master = engine.ctx.createGain();
    engine.master.gain.value = engine.muted ? 0 : 0.5;
    engine.master.connect(engine.ctx.destination);
    // The engine hum: a low sawtooth that follows the throttle.
    engine.engineOsc = engine.ctx.createOscillator();
    engine.engineOsc.type = 'sawtooth';
    engine.engineOsc.frequency.value = 52;
    const filter = engine.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    engine.engineGain = engine.ctx.createGain();
    engine.engineGain.gain.value = 0;
    engine.engineOsc.connect(filter);
    filter.connect(engine.engineGain);
    engine.engineGain.connect(engine.master);
    engine.engineOsc.start();
    engine.started = true;
  } catch (err) {
    engine.started = false;
  }
}

export function setMuted(engine, muted) {
  engine.muted = muted;
  if (engine.master && engine.ctx) {
    engine.master.gain.setTargetAtTime(muted ? 0 : 0.5, engine.ctx.currentTime, 0.05);
  }
}

// Throttle 0..1 drives the hum's volume and pitch.
export function updateEngineHum(engine, throttle, dt) {
  if (!engine.started) return;
  const t = engine.ctx.currentTime;
  engine.engineGain.gain.setTargetAtTime(throttle * 0.11, t, 0.08);
  engine.engineOsc.frequency.setTargetAtTime(52 + throttle * 46, t, 0.1);
  updateAmbientMusic(engine, dt);
}

// A slow Am – F – C – G arpeggio, one soft pluck at a time.
const MUSIC_NOTES = [
  220.0, 261.63, 329.63, 440.0, // Am
  174.61, 220.0, 261.63, 349.23, // F
  196.0, 246.94, 293.66, 392.0, // G (lift)
  130.81, 196.0, 261.63, 329.63, // C
];
function updateAmbientMusic(engine, dt) {
  engine.musicTimer -= dt;
  if (engine.musicTimer > 0) return;
  engine.musicTimer = 0.42;
  const freq = MUSIC_NOTES[engine.musicStep % MUSIC_NOTES.length];
  engine.musicStep += 1;
  pluck(engine, freq, 0.05, 1.6);
}

function pluck(engine, freq, volume, seconds) {
  if (!engine.started || engine.muted) return;
  const t = engine.ctx.currentTime;
  const osc = engine.ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  const gain = engine.ctx.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain);
  gain.connect(engine.master);
  osc.start(t);
  osc.stop(t + seconds + 0.05);
}

function blip(engine, freq, volume, seconds, type = 'sine') {
  if (!engine.started || engine.muted) return;
  const t = engine.ctx.currentTime;
  const osc = engine.ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const gain = engine.ctx.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain);
  gain.connect(engine.master);
  osc.start(t);
  osc.stop(t + seconds + 0.05);
}

// Named game events, one function each, so the main loop just calls them.
export function playScan(engine) {
  blip(engine, 880, 0.12, 0.18);
  setTimeout(() => blip(engine, 1318, 0.1, 0.22), 90);
}

export function playHarvest(engine) {
  blip(engine, 523, 0.14, 0.12, 'triangle');
  setTimeout(() => blip(engine, 784, 0.12, 0.16, 'triangle'), 70);
}

export function playRelic(engine) {
  [523, 659, 784, 1046].forEach((f, i) => {
    setTimeout(() => blip(engine, f, 0.14, 0.3, 'triangle'), i * 110);
  });
}

export function playDock(engine) {
  [392, 523, 659].forEach((f, i) => {
    setTimeout(() => blip(engine, f, 0.1, 0.2), i * 90);
  });
}

export function playHit(engine) {
  if (!engine.started || engine.muted) return;
  const t = engine.ctx.currentTime;
  const osc = engine.ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.exponentialRampToValueAtTime(50, t + 0.25);
  const gain = engine.ctx.createGain();
  gain.gain.setValueAtTime(0.16, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  osc.connect(gain);
  gain.connect(engine.master);
  osc.start(t);
  osc.stop(t + 0.3);
}

export function playCanister(engine) {
  blip(engine, 660, 0.12, 0.1, 'triangle');
  setTimeout(() => blip(engine, 990, 0.1, 0.14, 'triangle'), 60);
}

export function playWin(engine) {
  [523, 659, 784, 1046, 1318].forEach((f, i) => {
    setTimeout(() => blip(engine, f, 0.13, 0.4, 'triangle'), i * 130);
  });
}

export function playGameOver(engine) {
  [392, 330, 262, 196].forEach((f, i) => {
    setTimeout(() => blip(engine, f, 0.12, 0.4, 'sine'), i * 160);
  });
}
