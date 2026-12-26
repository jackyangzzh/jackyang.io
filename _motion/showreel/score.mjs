// 144 BPM, stereo. Cues use the same beat numbers as cut.js.
import { execFileSync } from 'node:child_process';

const rate = 48000,
  beat = 60 / 144,
  tau = Math.PI * 2;
const left = new Float32Array(20 * rate),
  right = new Float32Array(left.length);
const { sin, exp, tanh } = Math;
const pitch = (note) => tau * 440 * 2 ** ((note - 69) / 12);
let seed = 29443;
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}

function play(b, seconds, level, pan, sample) {
  const start = (Math.round(b * rate * beat) + left.length) % left.length;
  // Late cymbals, sweeps and notes ring into the opening downbeat.
  const length = Math.round(seconds * rate);
  const l = level * Math.sqrt(1 - pan),
    r = level * Math.sqrt(1 + pan);
  for (let i = 0; i < length; i++) {
    const v = sample(i / rate) * Math.min(1, i / 17, (length - i) / 350);
    const at = (start + i) % left.length;
    left[at] += l * v;
    right[at] += r * v;
  }
}

function kick(b, volume = 1) {
  play(b, 0.34, 0.76 * volume, 0, (t) => {
    const phase = tau * (46 * t + 2.8 * (1 - exp(-48 * t)) + 0.32 * (1 - exp(-430 * t)));
    return tanh(1.47 * sin(phase)) * exp(-10 * t) + 0.22 * noise() * exp(-700 * t);
  });
}
function clap(b, volume = 1) {
  play(b, 0.23, 0.26 * volume, 0, (t) => sin(tau * (174 * t + 0.8 * (1 - exp(-90 * t)))) * exp(-22 * t));
  for (const side of [-1, 1]) {
    let low = 0,
      mid = 0;
    play(b, 0.25, 0.38 * volume, side * 0.65, (t) => {
      low += 0.12 * (noise() - low);
      mid += 0.59 * (noise() - mid);
      const burst = t < 0.028 ? exp(-190 * (t % 0.0094)) : exp(-21 * (t - 0.028));
      return (mid - low) * burst;
    });
  }
}
function hat(b, volume, decay) {
  let last = 0;
  play(b, 0.24, volume, 0.35 * sin(b * 21), (t) => {
    const x = noise(),
      high = x - last;
    last = x;
    return high * exp(-decay * t);
  });
}

// F minor. The bass ducks under each kick, with sustained notes between the stabs.
const chords = [
  [29, 56, 60, 63, 67],
  [25, 56, 60, 63, 65],
  [32, 55, 60, 63, 70],
  [27, 55, 58, 65, 67],
];
function bass(b, note, length) {
  const w = pitch(note);
  play(b, length * beat, 0.29, 0, (t) => {
    const p = w * t + 0.24 * sin(2 * w * t) * exp(-24 * t);
    return (
      (tanh(1.85 * sin(p) + 0.43 * sin(2 * p) + 0.28 * sin(3 * p)) + 0.14 * sin(4.01 * p)) *
      (1 - exp(-120 * t)) *
      exp(-2.2 * t)
    );
  });
}
function stab(b, chord, level, decay = 8) {
  for (const side of [-1, 1]) {
    for (const note of chord) {
      const w = pitch(note) * (1 + side * 0.0029);
      play(b, 1.5, 0.053 * level, side * 0.79, (t) => {
        const phase = w * t;
        const bright = exp(-17 * t);
        return (
          (sin(phase) +
            0.45 * sin(2 * phase) * bright +
            0.3 * sin(3 * phase) * bright +
            0.21 * sin(4 * phase) * bright +
            0.17 * sin(5 * phase) * bright) *
          (1 - exp(-160 * t)) *
          exp(-decay * t)
        );
      });
    }
  }
}
function bell(b, note, level, decay = 7) {
  const w = pitch(note);
  play(b, 1.84, level, 0.24 * sin(b), (t) => {
    const p = w * t;
    return (
      (sin(p + 0.92 * sin(p * 2.01) * exp(-15 * t)) +
        0.26 * sin(p * 2.003) +
        0.13 * sin(p * 4.12) * exp(-11 * t)) *
      exp(-decay * t)
    );
  });
}
for (let bar = 0; bar < 11; bar++) {
  const b = bar * 4;
  const [root, ...chord] = chords[[0, 0, 1, 2, 3, 1, 0, 3, 1, 2, 3][bar]];
  const fill = bar === 5 || bar === 7 || bar === 10;
  kick(b);
  stab(b, chord, 1.1, fill ? 4.5 : 7.5);
  bass(b + 0.16, root, fill ? 1.21 : 0.53);
  if (bar === 10) break;
  if (bar !== 7) clap(b + 1);
  if (fill) {
    stab(b + 1.5, chord, 0.87);
    kick(b + 1.5, 0.85);
    bass(b + 1.66, root + 12, 0.48);
    for (let i = 0; i < (bar === 7 ? 3 : 7); i++) clap(b + 2 + i / 4, 0.18 + 0.082 * i);
    continue;
  }
  for (const offset of [1, 2, 3]) kick(b + offset, 0.86);
  clap(b + 3);
  for (const offset of [0.5, 1.5, 2.5, 3.5]) {
    hat(b + offset, 0.118, 23);
    hat(b + offset + 0.26, 0.055, 72);
  }
  bass(b + 0.76, root + 12, 0.23);
  bass(b + 1.24, root, 0.63);
  bass(b + 2.19, root, 0.44);
  bass(b + 2.75, root + 7, 0.24);
  bass(b + 3.22, root + 12, 0.62);
  stab(b + 0.75, chord, 0.62, 12);
  stab(b + 1.5, chord, 0.82);
  stab(b + 2.75, chord, 1);
  stab(b + 3.5, chord, 0.68);
}

// A short rising hook, with a brighter answer at the task check and the checkout.
for (const [b, n] of [
  [0, 72],
  [0.75, 75],
  [1.5, 77],
  [3, 84],
  [4, 80],
  [5, 77],
  [5.625, 75],
  [6.75, 75],
  [8, 72],
  [8.75, 75],
  [9.5, 77],
  [11.5, 80],
  [11.77, 84],
  [14, 79],
  [15.5, 75],
  [16.56, 77],
  [17.5, 70],
  [18.75, 75],
  [20, 77],
  [20.75, 80],
  [21.5, 84],
  [24, 72],
  [25, 75],
  [25.5, 77],
  [26.75, 80],
  [28.35, 82],
  [29.5, 79],
  [32, 89],
  [32.25, 96],
  [34, 84],
  [35.5, 80],
  [36, 82],
  [37, 84],
  [38.75, 79],
  [39.5, 75],
  [41, 77],
  [42, 79],
  [42.5, 80],
  [43, 77],
  [43.5, 80],
  [44, 84],
  [45.5, 80],
  [46.25, 77],
  [47, 75],
  [47.5, 79],
]) {
  bell(b, n, 0.112, 6);
  bell(b + 0.75, n, 0.03, 6);
}
for (const [b, duration] of [
  [0.58, 0.31],
  [2.44, 0.34],
  [4.36, 0.26],
  [8.56, 0.30],
  [9.48, 0.25],
  [11.72, 0.34],
  [15.24, 0.54],
  [20, 0.3],
  [22, 0.34],
  [24.52, 0.48],
  [26.86, 0.32],
  [28.14, 0.39],
  [31.2, 0.28],
  [32.58, 0.23],
  [34.27, 0.31],
  [36.5, 0.39],
  [40.48, 0.33],
  [42.08, 0.26],
  [43.83, 0.32],
  [45.28, 0.48],
  [46.24, 0.4],
  [47.5, 0.48],
  [48, 0.33],
]) {
  for (const side of [-1, 1]) {
    let band = 0,
      low = 0;
    play(b - duration / beat, 2 * duration, 0.31, side * 0.86, (t) => {
      const x = (t - duration) / duration;
      const env = exp(-7 * x * x);
      band += (0.036 + 0.17 * env) * (noise() - band);
      low += 0.018 * (band - low);
      return (band - low) * env;
    });
  }
}
// Shutter, avatar and checkout accents.
for (const [b, count, step] of [
  [3.22, 2, 0.075],
  [4.94, 4, 0.12],
  [9.42, 5, 0.08],
  [19.04, 3, 0.32],
  [22.22, 5, 0.18],
  [28.6, 6, 0.14],
  [31.08, 2, 0.1],
  [36.8, 4, 0.14],
  [40.86, 5, 0.11],
  [43.83, 4, 0.19],
]) {
  for (let i = 0; i < count; i++) {
    const w = pitch(85 - i * 2);
    play(
      b + i * step,
      0.105,
      0.143,
      (i / count - 0.5) * 1.5,
      (t) => 0.57 * noise() * exp(-124 * t) + sin(w * t) * exp(-62 * t) + 0.4 * sin(2.4 * w * t) * exp(-94 * t),
    );
  }
}
kick(42);
clap(42);
clap(42.5, 0.5);
kick(43);
// Keep the pulse through the gallery. A rising pickup resolves on beat zero.
bass(43.12, 29, 0.76);
stab(43, chords[0].slice(1), 1.04, 3.25);
for (const b of [44, 45, 46, 47]) {
  kick(b, 0.88);
  if (b % 2) clap(b, 0.83);
  hat(b + 0.5, 0.108, 21);
  bass(b + 0.2, [29, 41, 36, 39][b - 44], 0.65);
}
stab(44.75, chords[0].slice(1), 0.86);
stab(46, chords[3].slice(1), 0.91, 4.2);
stab(47.5, chords[3].slice(1), 0.65);
for (let i = 0; i < 6; i++) hat(47.25 + i * 0.125, 0.049 + i * 0.013, 61);

// Read the two early reflections from the same circular timeline as the dry tracks.
const pcm = new Float32Array(left.length * 2);
for (let i = 0; i < left.length; i++) {
  let l = left[i],
    r = right[i];
  for (const delay of [1577, 3451]) {
    const prev = (i + left.length - delay) % left.length;
    l += 0.074 * right[prev];
    r += 0.074 * left[prev];
  }
  pcm[2 * i] = 0.764 * tanh(l * 1.15);
  pcm[2 * i + 1] = 0.764 * tanh(r * 1.15);
}
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-f',
    'f32le',
    '-ar',
    String(rate),
    '-ac',
    '2',
    '-i',
    '-',
    '-c:a',
    'pcm_s24le',
    'out/score.wav',
  ],
  { input: pcm },
);
