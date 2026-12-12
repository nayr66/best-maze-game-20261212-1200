// Tiny WebAudio voice of the maze: soft steps, chalk scratches, relic chimes,
// the hush bell, a warden's catch, and the dawn door opening. No audio files.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  step() { tone(180 + Math.random() * 40, 0.07, 'triangle', 0.03); },
  chalk() { tone(900, 0.12, 'sawtooth', 0.015, 500); },
  pickup() { tone(660, 0.14, 'sine', 0.06, 990); },
  relic() { tone(523, 0.3, 'sine', 0.08); setTimeout(() => tone(784, 0.4, 'sine', 0.08), 110); },
  key() { tone(1180, 0.18, 'square', 0.03, 1560); },
  gate() { tone(140, 0.5, 'sawtooth', 0.05, 70); },
  bell() { tone(1046, 0.9, 'sine', 0.09); tone(1568, 0.7, 'sine', 0.04); },
  flare() { tone(300, 0.4, 'sawtooth', 0.05, 1400); },
  catch() { tone(220, 0.6, 'sawtooth', 0.09, 55); },
  wrongTurn() { tone(196, 0.25, 'triangle', 0.05, 147); },
  dawn() {
    [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.7, 'sine', 0.08), i * 140));
  },
};
