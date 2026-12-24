// audio-synth.js — a gentle generated score and every sound effect,
// synthesised live with WebAudio. No audio files anywhere.

let actx = null;
let masterGain = null;
let musicTimer = 0;
let chordIndex = 0;
let muted = false;

// A slow folk progression in D: D – Bm – G – A, tinted per region.
const CHORDS = [
  [146.83, 220.0, 293.66, 369.99],
  [123.47, 185.0, 246.94, 293.66],
  [98.0, 196.0, 246.94, 293.66],
  [110.0, 220.0, 277.18, 329.63],
];
const MELODY = [587.33, 659.25, 739.99, 659.25, 587.33, 493.88, 587.33, 440.0, 493.88, 587.33, 659.25, 587.33];
let melodyIndex = 0;

export function startAudio() {
  if (actx) {
    if (actx.state === 'suspended') actx.resume();
    return;
  }
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    actx = null;
    return;
  }
  masterGain = actx.createGain();
  masterGain.gain.value = muted ? 0 : 0.5;
  masterGain.connect(actx.destination);
}

export function setMuted(value) {
  muted = value;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!actx || muted) return;
  const t0 = actx.currentTime + when;
  const osc = actx.createOscillator();
  const gain = actx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(masterGain);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, when = 0) {
  if (!actx || muted) return;
  const t0 = actx.currentTime + when;
  const len = Math.max(1, Math.floor(actx.sampleRate * dur));
  const buffer = actx.createBuffer(1, len, actx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = actx.createBufferSource();
  src.buffer = buffer;
  const filter = actx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = actx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(masterGain);
  src.start(t0);
}

// Called every frame; schedules the next pad chord and melody note in time.
export function updateMusic(dt, regionId, night) {
  if (!actx || muted) return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  musicTimer = 2.4;
  const chord = CHORDS[chordIndex % CHORDS.length];
  chordIndex++;
  const bright = regionId === 'canyon' ? 1.5 : regionId === 'frost' ? 2 : 1;
  for (const freq of chord) {
    tone(freq * bright, 3.4, 'triangle', night ? 0.028 : 0.042);
    tone(freq * bright * 2, 2.6, 'sine', 0.012);
  }
  if (!night || chordIndex % 2 === 0) {
    const note = MELODY[melodyIndex % MELODY.length];
    melodyIndex++;
    tone(note * (regionId === 'frost' ? 1.5 : 1), 1.1, 'sine', 0.05, 0.55);
    tone(note * 2, 0.7, 'sine', 0.014, 0.55);
  }
  if (regionId === 'forest') {
    // distant birdsong chirps among the pines
    const base = 2200 + Math.random() * 900;
    tone(base, 0.09, 'sine', 0.016, 1.2, base * 1.25);
    tone(base * 1.12, 0.08, 'sine', 0.013, 1.38, base * 0.95);
  }
}

export const sfx = {
  shard() { tone(1318.5, 0.16, 'sine', 0.09); tone(1975.5, 0.22, 'sine', 0.06, 0.05); },
  chest() { tone(523.25, 0.18, 'triangle', 0.1); tone(659.25, 0.18, 'triangle', 0.1, 0.1); tone(783.99, 0.34, 'triangle', 0.11, 0.2); },
  swing() { noiseBurst(0.14, 0.12, 2600); },
  hitFoe() { noiseBurst(0.12, 0.16, 900); tone(220, 0.14, 'square', 0.05, 0, 130); },
  foeDown() { tone(392, 0.16, 'triangle', 0.09, 0, 196); noiseBurst(0.2, 0.08, 600, 0.02); },
  hurt() { tone(196, 0.22, 'sawtooth', 0.07, 0, 130); },
  talk() { tone(880, 0.07, 'sine', 0.05); },
  quest() { tone(587.33, 0.2, 'triangle', 0.1); tone(880, 0.32, 'triangle', 0.1, 0.13); },
  buy() { tone(987.77, 0.12, 'sine', 0.09); tone(1318.5, 0.24, 'sine', 0.09, 0.08); },
  denied() { tone(233.08, 0.18, 'square', 0.045); tone(220, 0.22, 'square', 0.045, 0.14); },
  door() { noiseBurst(0.28, 0.07, 420); tone(146.83, 0.3, 'triangle', 0.06, 0.05); },
  beacon() { tone(293.66, 0.8, 'triangle', 0.12); tone(440, 0.9, 'triangle', 0.1, 0.16); tone(587.33, 1.2, 'triangle', 0.1, 0.32); noiseBurst(0.7, 0.05, 1400, 0.1); },
  bell() { tone(659.25, 2.2, 'sine', 0.14); tone(987.77, 1.7, 'sine', 0.07); tone(1318.5, 1.1, 'sine', 0.04); },
  brazier() { noiseBurst(0.4, 0.1, 1100); tone(523.25, 0.4, 'triangle', 0.07, 0.06); },
  splash() { noiseBurst(0.22, 0.06, 800); },
  sheep() { tone(659.25, 0.14, 'sawtooth', 0.028, 0, 587.33); tone(659.25, 0.12, 'sawtooth', 0.024, 0.16, 554.37); },
  discovery() { tone(739.99, 0.22, 'sine', 0.09); tone(1108.7, 0.4, 'sine', 0.08, 0.14); },
  death() { tone(293.66, 0.7, 'triangle', 0.11, 0, 146.83); tone(220, 1.1, 'triangle', 0.09, 0.4, 110); },
  win() { [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, 0.9, 'triangle', 0.11, i * 0.18)); },
};
