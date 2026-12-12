#!/usr/bin/env bash
# Produce both muted variants and a poster with the complete opening headline.
set -euo pipefail
cd "$(dirname "$0")"
FF=${FFMPEG_PATH:-ffmpeg}
master=${1:?Pass the rendered master MP4}
target=../../assets/video/jack-yang-full-stop
mkdir -p out
input=(-hide_banner -loglevel error -y -i "$master" -an -vf "fps=30,scale=1600:900:flags=lanczos" -g 60)
"$FF" "${input[@]}" -c:v libx264 -preset slow -crf 23 -movflags +faststart out/web.mp4
"$FF" "${input[@]}" -c:v libsvtav1 -preset 5 -crf 36 out/web.webm
"$FF" -hide_banner -loglevel error -y -ss 3.16 -i "$master" -frames:v 1 -vf scale=1600:900:flags=lanczos out/poster.png
cwebp -quiet -q 85 out/poster.png -o out/poster.webp
mv out/web.mp4 "$target-web.mp4"
mv out/web.webm "$target-web.webm"
mv out/poster.webp "$target-poster.webp"
