# Full Stop

The 20-second reel opens on the waveform. At 1.5 seconds it enters a Teams meeting. The chat and Planner task use the wording from the Microsoft demo at 1:02–1:05, re-typeset over a wider shot from the same demo. Mesh follows at 6.5 seconds, Holos at 9.85, FakeHaul at 14 and the closing filmstrip at 17.

## Render

Run from this directory with the repository's npm dependencies, Chrome, FFmpeg with libx264 and libsvtav1, ffprobe and cwebp. The original clips stay local in `media/src`. See `extract.sh` for their names and source IDs.

```sh
./extract.sh
node render.mjs --stills
node score.mjs
node render.mjs --crf 13 --audio out/score.wav --out out/Jack-Yang-Full-Stop.mp4
./web.sh out/Jack-Yang-Full-Stop.mp4
```

Inspect the stills before rendering the master. The last command replaces the two silent encodes and poster in `assets/video`. The scored master stays in the ignored output folder. Run `npm test` at the repository root after replacing the site assets.

## Local verification, December 11, 2026

All three files decoded through FFmpeg and reached the end in Chrome with zero dropped frames. The 1920×1080 master had 1,200 frames at 60 fps and a stereo 48 kHz AAC score. Each 1600×900 web encode had 600 frames at 30 fps. Playback used the homepage with looping disabled for one pass, testing AV1 and the H.264 fallback separately. The poster, headline, chat and scrubber were checked at 320, 390 and 1366 CSS pixels.
