// Full Stop • original stereo score. 120 BPM, 48 kHz. Run with node score.mjs.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const rate = 48000;
const mix = new Float32Array(20 * rate * 2);
const tau = Math.PI * 2;
const hz = key => 440 * 2 ** ((key - 69) / 12);
let seed = 4321;
const noise = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 2147483648 - 1);

function play(at, length, amp, pan, sample) {
  const start = Math.round(at * rate);
  const left = amp * Math.sqrt(1 - pan), right = amp * Math.sqrt(1 + pan);
  const count = Math.min(Math.round(length * rate), mix.length / 2 - start);
  for (let i = 0; i < count; i++) {
    const v = sample(i / rate) * Math.min(1, i / 48, (count - i) / 480);
    mix[2 * (start + i)] += v * left;
    mix[2 * (start + i) + 1] += v * right;
  }
}

// Glass has a short, bright attack and alternating dotted echoes.
function glass(at, key, amp, pan = 0) {
  const w = tau * hz(key);
  for (let n = 0; n < 3; n++) {
    play(at + n * .375, 1.3, amp * .26 ** n, n % 2 ? -pan : pan, t =>
      Math.sin(w * t + 1.35 * Math.exp(-24 * t) * Math.sin(w * 2.01 * t)) * Math.exp(-5 * t));
  }
}

function pulse(at, gain) {
  play(at, .44, gain, 0, t => Math.sin(tau * (49 * t + 2.65 * (1 - Math.exp(-58 * t)))) * Math.exp(-11 * t));
}

function tick(at, amp, pan) {
  let last = 0;
  play(at, .09, amp, pan, t => {
    const next = noise();
    const v = next - last;
    last = next;
    return v * Math.exp(-75 * t);
  });
}

function sweep(at, length, amp) {
  for (const side of [-1, 1]) {
    let low = 0, high = 0;
    play(at - length, length + .28, amp, .85 * side, t => {
      const level = Math.exp(-Math.abs(t - length) * (t < length ? 4 / length : 18));
      low += (.035 + .22 * level) * (noise() - low);
      high += .03 * (low - high);
      return (low - high) * level;
    });
  }
}

// The meeting stays sparse. The harmony opens out into the avatar and XR shots.
const bars = [
  [1.5, 38, 57, 61, 64, 69], [3.5, 33, 57, 59, 64, 68],
  [5.15, 35, 54, 57, 62, 69], [6.5, 31, 55, 59, 62, 69],
  [8, 38, 54, 57, 61, 64], [9.85, 35, 54, 57, 62, 66],
  [11.35, 31, 55, 59, 62, 66], [12.5, 33, 52, 59, 61, 64],
  [14, 35, 54, 57, 62, 66], [15.5, 31, 55, 59, 62, 69],
  [17, 33, 52, 57, 59, 64], [18.4, 38, 54, 57, 61, 64],
];
bars.forEach(([at, bass, ...notes], i) => {
  const length = (bars[i + 1]?.[0] ?? 19.6) - at;
  pulse(at, .45);
  play(at, length, .225, 0, t => {
    const p = tau * hz(bass) * t;
    return (Math.sin(p) + .36 * Math.sin(2 * p) + .17 * Math.sin(3 * p)) * Math.exp(-1.7 * t) * (1 - Math.exp(-20 * t));
  });
  notes.forEach((key, n) => {
    for (const side of [-1, 1]) {
      const w = tau * hz(key) * (1 + side * .002);
      play(at + .024 * n, length + .55, .034, .77 * side, t =>
        (Math.sin(w * t) + .22 * Math.sin(2 * w * t)) * (1 - Math.exp(-7 * t)) * Math.exp(-3 * Math.max(0, t - length + .35)));
    }
  });
});

for (const [t, key] of [[0, 74], [.5, 76], [1, 81], [1.5, 69], [3.5, 73], [4.75, 76], [5.15, 81], [5.31, 86], [6.5, 83], [7.2, 81], [8, 78], [8.75, 76], [9.25, 73], [10.65, 78], [11.35, 74], [12.75, 76], [14, 81], [14.5, 85], [14.625, 86], [15.24, 83], [15.44, 81], [15.64, 78], [17.65, 69], [18.4, 74]]) {
  glass(t, key, .14, .35 * Math.cos(t * 7));
}
for (const at of [0, 1, 2.25, 3, 4.75, 7.25, 8.75, 9.5, 10.65, 12.3, 14.75, 15.24, 15.44, 15.64, 16.5, 17.65]) pulse(at, .31);
for (const at of [1.5, 3.5, 6.5, 8, 9.85, 10.85, 14, 15.2, 17, 18.4]) sweep(at, .42, .16);
for (let i = 0; i < 42; i++) {
  const t = 6.5 + i * .25;
  if (t < 9.8 || t >= 11) tick(t, i % 2 ? .066 : .03, i % 2 ? .32 : -.32);
}
// Typing, finger joints, odometer, then the filmstrip landing.
for (const [at, count, step] of [[4.1, 3, .14], [9.89, 8, .046], [12.45, 9, .038], [13.53, 11, .039], [17, 5, .047]]) {
  for (let i = 0; i < count; i++) tick(at + i * step, .1, i / count - .5);
}
for (let i = 0; i < mix.length; i++) {
  mix[i] = .86 * Math.tanh(mix[i] * 1.75) * Math.min(1, (mix.length - i) / (rate * 1.25));
}
mkdirSync(new URL('out/', import.meta.url), { recursive: true });
execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(rate),
  '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', fileURLToPath(new URL('out/score.wav', import.meta.url))], { input: mix });
