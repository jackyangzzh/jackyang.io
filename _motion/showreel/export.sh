#!/usr/bin/env bash
# Package the scored master and silent loops for the portfolio.
set -euo pipefail
cd "$(dirname "$0")"
node score.mjs
ffmpeg -loglevel error -y -i out/picture.mp4 -i out/score.wav -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 256k -movflags +faststart -metadata title="Jack Yang — Showreel" out/Jack-Yang-Showreel.mp4
input=(-loglevel error -y -i out/picture.mp4 -vf 'fps=30:round=up,scale=1600:900:flags=lanczos' -g 60)
ffmpeg "${input[@]}" -c:v libx264 -preset slow -crf 23 -movflags +faststart out/web.mp4
ffmpeg "${input[@]}" -c:v libsvtav1 -preset 5 -crf 35 out/web.webm
ffmpeg -v error -y -i out/picture.mp4 -frames:v 1 -vf scale=1600:900:flags=lanczos out/poster.png
cwebp -quiet -q 88 out/poster.png -o out/poster.webp
target=../../assets/video/jack-yang-showreel
mv out/web.mp4 "$target.mp4"
mv out/web.webm "$target.webm"
mv out/poster.webp "$target.webp"
./encode-loop.sh out/picture.mp4 "$target-mobile.mp4" 768 25
./images.sh "$target.mp4" "$target"
