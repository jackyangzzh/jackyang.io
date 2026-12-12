// In Turn. Four eight-beat phrases at 96 BPM. All sounds are synthesized here.
import { execFileSync } from 'node:child_process';

const rate = 48000, beat = .625, tau = 2 * Math.PI;
const left = new Float32Array(20 * rate), right = new Float32Array(left.length);
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
let state = 1459;
function random() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 2147483648 - 1;
}
function layer(at, length, level, pan, wave) {
  const start = Math.round(at * rate);
  const count = Math.min(Math.ceil(length * rate), left.length - start);
  const l = level * Math.sqrt(1 - pan), r = level * Math.sqrt(1 + pan);
  for (let i = 0; i < count; i++) {
    const v = wave(i / rate) * Math.min(1, i / 28, (count - i) / 240);
    left[start + i] += l * v;
    right[start + i] += r * v;
  }
}

// Hammered electric keys. The upper partials decay faster than the fundamental.
function key(at, midi, velocity, pan) {
  const w = tau * hz(midi);
  layer(at, 3.2, velocity, pan, t => {
    const tine = Math.sin(w * t + .62 * Math.sin(2.003 * w * t) * Math.exp(-12 * t));
    return (1 - Math.exp(-220 * t)) * (tine * Math.exp(-2.4 * t)
      + .36 * Math.sin(w * 1.003 * t) * Math.exp(-3.1 * t)
      + .16 * Math.sin(w * 4.014 * t) * Math.exp(-8 * t)
      + .058 * Math.sin(w * 7.051 * t) * Math.exp(-21 * t));
  });
}
const changes = [
  [0, 39, 55, 58, 62, 65], [3.25, 36, 55, 58, 62, 63],
  [5.75, 32, 55, 58, 60, 63], [7.92, 34, 53, 58, 60, 65],
  [9.25, 39, 55, 58, 62, 65], [10.98, 43, 55, 58, 63, 67],
  [12.5, 32, 56, 60, 63, 67], [15, 34, 53, 58, 62, 65],
  [16.5, 39, 55, 58, 62, 65]
];
changes.forEach(([at, root, ...chord], i) => {
  const duration = (changes[i + 1]?.[0] ?? 19.2) - at;
  const w = tau * hz(root);
  layer(at, duration + .18, .185, 0, t =>
    (Math.sin(t * w) + .29 * Math.sin(2 * t * w)) * (1 - Math.exp(-48 * t)) * Math.exp(-1.45 * t));
  chord.forEach((note, j) => {
    key(at + .023 * j, note, .053, -.42 + .28 * j);
    for (const side of [-1, 1]) {
      const w = tau * hz(note) * (1 + .0018 * side);
      layer(at, duration + .65, .028, side * .94, t =>
        Math.sin(w * t + .27 * Math.sin(3.7 * t + j)) * (1 - Math.exp(-3 * t))
        * Math.exp(-4.5 * Math.max(0, t - duration + .32)));
    }
  });
});

// A rising three-note figure hesitates at the correction, then resolves.
for (const [at, note] of [[.062, 67], [.625, 70], [1.25, 77], [2.19, 74], [3.25, 72],
  [4.12, 67], [5.75, 68], [6.56, 70], [7.92, 77], [8.44, 74], [9.25, 70],
  [9.85, 67], [10.98, 75], [11.56, 74], [12.5, 72], [13.75, 68], [14.38, 70],
  [15, 74], [16.5, 67], [16.81, 70], [17.13, 77], [17.75, 75], [18.38, 63]]) {
  key(at, note, .122, .26 * Math.sin(at * 3));
}

function impact(at, level) {
  layer(at, .58, level, 0, t => Math.sin(tau * (48 * t + 3.7 * (1 - Math.exp(-39 * t)))) * Math.exp(-10 * t));
}
for (const at of [0, 1.25, 3.25, 5.75, 7.92, 9.25, 10.98, 12.5, 15, 16.5]) impact(at, .26);

// Each surface has a different resonant click. Use the same acceleration as the split flaps.
function clack(at, freq, gain, pan) {
  const w = tau * freq;
  layer(at, .115, gain, pan, t => .77 * random() * Math.exp(-300 * t)
    + Math.exp(-87 * t) * (.85 * Math.sin(w * t) + .38 * Math.sin(w * 2.43 * t) + .15 * Math.sin(w * 4.82 * t)));
}
for (let i = 0; i < 18; i++) clack(.07 + i * .15, 470 + i * 22, .027, i / 12 - .76);
for (let i = 0; i < 24; i++) clack(3.34 + .055 * i + .0007 * i * i, 1140, .036, .39);
for (let i = 0; i < 3; i++) {
  for (const x of [1 / 3, 2 / 3, 1]) {
    const fraction = .5 - Math.sin(Math.asin(1 - 2 * x) / 3);
    const at = 5.75 + .36 + i * .09 + 1.67 * fraction;
    clack(at - .043, 1322, .09, i * .36 - .32);
    clack(at, 390 + i * 40, .24, i * .36 - .32);
    clack(at + .017, 685, .072, i * .36 - .32);
  }
}
clack(10.79, 940, .17, -.45);
clack(11.26, 248, .42, .41);
clack(11.279, 569, .21, .41);
impact(11.26, .26);
for (let i = 0; i < 68; i++) {
  const u = i / 68;
  const at = 13.08 + 1.31 * u + .52 * u ** 5;
  clack(at, 290 + 121 * Math.sin(Math.PI * u), .039 + .012 * random(), .33);
}
clack(14.93, 224, .22, .37);

// Filtered air follows the camera. Short stereo reflections put the mechanics in one room.
for (const [at, length] of [[2.77, .65], [3.91, .53], [6.39, .52], [11.13, .41], [13.79, .86], [15.96, .61], [16.63, .43]]) {
  for (const side of [-1, 1]) {
    let body = 0, low = 0;
    layer(at - length, length * 2, .227, .84 * side, t => {
      const env = Math.exp(-(((t - length) / (.41 * length)) ** 2));
      body += (.015 + .078 * env) * (random() - body);
      low += .017 * (body - low);
      return (body - low) * env;
    });
  }
}
const stereo = new Float32Array(2 * left.length);
for (let i = 0; i < left.length; i++) {
  for (const [offset, gain] of [[1879, .087], [3361, .075], [15123, .103]]) {
    if (i < offset) continue;
    left[i] += gain * right[i - offset];
    right[i] += gain * left[i - offset];
  }
  const level = .84 * Math.min(1, (left.length - i) / rate);
  stereo[i * 2] = level * Math.tanh(left[i] * 1.57);
  stereo[i * 2 + 1] = level * Math.tanh(right[i] * 1.57);
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(rate), '-ac', '2',
  '-i', '-', '-c:a', 'pcm_s24le', 'out/score.wav'], { input: stereo });
