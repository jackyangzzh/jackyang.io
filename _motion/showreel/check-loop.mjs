// Track the Copilot title or FakeHaul storefront through the splice at 960×540.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const w = 194,
  h = 112,
  stride = w * h;
function travel(before, after) {
  let best = Infinity,
    shift = 0;
  for (let dx = -20; dx <= 20; dx++) {
    let error = 0;
    for (let y = 4; y < h - 4; y++) {
      for (let x = 20; x < w - 20; x++) {
        const i = y * w + x;
        error += Math.abs(before[i] - after[i + dx]);
      }
    }
    if (error < best) {
      best = error;
      shift = dx;
    }
  }
  return shift;
}

const files = process.argv.slice(2);
assert(files.length, 'Pass the exported loops to check-loop.mjs');
for (const file of files) {
  const demo = /checkout(?:-mobile)?\.(mp4|avif|gif)$/.test(file);
  const duration = demo ? 15 : 20;
  const gif = file.endsWith('.gif');
  const span = gif ? 0.2 : 0.1;
  const frames = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-xerror',
    '-i',
    file,
    // The first AVIF stream is the still cover. The second is the animation.
    '-map',
    file.endsWith('.avif') ? '0:v:1' : '0:v:0',
    '-vf',
    `select='lt(t,${span})+gte(t,${duration - span})',scale=960:540:flags=area,format=gray,crop=194:112:388:132`,
    '-fps_mode',
    'passthrough',
    '-f',
    'rawvideo',
    '-',
  ]);
  const n = frames.length / stride;
  const counts = gif ? [6] : demo ? [12] : [6, 12];
  assert(counts.includes(n), file + ' has an unexpected duration or frame rate');
  const at = (i) => {
    const start = ((i + n) % n) * stride;
    return frames.subarray(start, start + stride);
  };
  const shifts = [-2, -1, 0].map((i) => travel(at(i), at(i + 1)));
  console.log(file, 'horizontal movement in pixels before, across and after the loop', shifts);
  assert(
    shifts.every((v) => v < 0) && Math.max(...shifts) - Math.min(...shifts) <= 1,
    'Gallery paused or changed speed',
  );
}
