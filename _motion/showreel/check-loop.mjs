// Track the Copilot title horizontally through the splice at 960×540.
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
assert(files.length, 'Pass the exported videos to check-loop.mjs');
for (const file of files) {
  const frames = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-xerror',
    '-i',
    file,
    '-vf',
    "select='lt(t,0.1)+gte(t,19.9)',scale=960:540:flags=area,format=gray,crop=194:112:388:132",
    '-fps_mode',
    'passthrough',
    '-f',
    'rawvideo',
    '-',
  ]);
  const n = frames.length / stride;
  assert(n === 6 || n === 12, file + ' must have 20 seconds at 30 or 60 fps');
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
