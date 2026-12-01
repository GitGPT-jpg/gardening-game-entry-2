// Sunnypatch Garden — tiny synthesized sounds, no audio files.
// Every effect is a short oscillator blip through the Web Audio API,
// created on the first user gesture so browsers allow it.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (ctx === null) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freqStart, freqEnd, duration, type, volume, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function plantSound() {
  blip(320, 180, 0.12, 'sine', 0.12);
  blip(520, 340, 0.1, 'triangle', 0.08, 0.05);
}

export function waterSound() {
  blip(900, 300, 0.22, 'sine', 0.1);
  blip(700, 240, 0.2, 'sine', 0.07, 0.08);
  blip(1100, 420, 0.16, 'sine', 0.05, 0.14);
}

export function harvestSound() {
  blip(523, 523, 0.09, 'triangle', 0.12);
  blip(659, 659, 0.09, 'triangle', 0.12, 0.08);
  blip(784, 784, 0.16, 'triangle', 0.12, 0.16);
}

export function coinSound() {
  blip(988, 988, 0.08, 'square', 0.05);
  blip(1319, 1319, 0.14, 'square', 0.05, 0.07);
}

export function clickSound() {
  blip(600, 500, 0.05, 'sine', 0.06);
}

export function daySound() {
  blip(392, 392, 0.12, 'triangle', 0.09);
  blip(523, 523, 0.12, 'triangle', 0.09, 0.1);
  blip(659, 659, 0.2, 'triangle', 0.09, 0.2);
}

export function errorSound() {
  blip(220, 160, 0.14, 'sawtooth', 0.05);
}
