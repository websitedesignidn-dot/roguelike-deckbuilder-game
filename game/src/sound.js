// Tiny WebAudio synth: no audio files, everything is oscillators + noise.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator(), gain = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.08),
  card: () => { tone(440, 0.1, 'triangle', 0.1, 660); },
  hit: () => { tone(180, 0.16, 'sawtooth', 0.14, 70); tone(90, 0.2, 'square', 0.08, 50); },
  hurt: () => tone(140, 0.22, 'sawtooth', 0.13, 65),
  block: () => tone(320, 0.12, 'square', 0.07, 240),
  heal: () => { tone(523, 0.16, 'sine', 0.1); tone(784, 0.22, 'sine', 0.1, null, 0.1); },
  gold: () => { tone(988, 0.09, 'triangle', 0.1); tone(1319, 0.14, 'triangle', 0.1, null, 0.07); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.16)),
  turn: () => tone(392, 0.09, 'triangle', 0.08, 523),
};
