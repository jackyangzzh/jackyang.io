# In Turn

A 20-second animated illustration of a meeting agent following a correction. Maya and Leo are fictional. All geometry, lettering, music and sound effects are generated locally. The only asset input is the portfolio's Archivo font.

| Start | Shot |
| --- | --- |
| 0.00 | A bank of moving fins carries Maya's suggestion to launch Friday. |
| 3.25 | A red arc sweeps around the dial as she hesitates. |
| 5.75 | The mechanical calendar flips from Friday to Monday. |
| 9.25 | Leo agrees and the switch clicks into place. |
| 12.50 | The meeting agent prints the confirmed date. |
| 16.50 | A red helix closes on Jack Yang and “AI that keeps up.” |

## Build

From this directory on a Metal-capable Mac with Swift, Node, FFmpeg (libx264, libsvtav1 and AAC) and cwebp, run the following.

```sh
./render.sh --stills 0.8 2.9 4.6 6 7.3 8.6 10 11.4 14.9 16 18.15
./render.sh
./export.sh
```

Review the PNGs in `out/` before the full render. The Swift program lays out Archivo with Core Text and streams frames from the Metal renderer to FFmpeg. The export script synthesizes the score and writes `out/Jack-Yang-In-Turn.mp4`. The silent encodes and poster stay alongside it in `out/` as `web.mp4`, `web.webm` and `poster.webp`. The homepage uses the [showreel](../showreel/README.md).

## Local verification

On December 11, 2026, FFmpeg decoded all three files without errors. Chrome played the 1920×1080 H.264 master (1,200 frames) and both 1600×900 web files (600 frames each) to the end with zero dropped frames. The master has 48 kHz stereo AAC. The homepage used AV1 by default. Removing the AV1 source in the test browser exercised H.264. The player was checked at 320, 390 and 1366 CSS pixels.
