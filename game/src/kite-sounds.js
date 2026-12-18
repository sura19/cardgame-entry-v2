// kite-sounds.js — synthesised WebAudio only: string plucks, paper
// flutters and a win flourish. No audio files, nothing loaded.
let ctx = null;
let muted = false;

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, start, length, type = 'triangle', gain = 0.08) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime + start);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + length);
  } catch (err) { /* sound is decoration; never break the duel */ }
}

export function playFlySound() { tone(520, 0, 0.16); tone(780, 0.07, 0.18); }
export function playComboSound() { [660, 880, 1100].forEach((f, i) => tone(f, i * 0.08, 0.2)); }
export function playCutSound() { tone(180, 0, 0.25, 'sawtooth', 0.05); }
export function playWinSound() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.35)); }
export function playLossSound() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.35)); }
