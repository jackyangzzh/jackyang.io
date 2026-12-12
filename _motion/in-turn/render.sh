#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
swiftc -O Render.swift -o out/render
if [[ ${1:-} == --stills ]]; then
  out/render "$@"
  exit
fi
out/render | ffmpeg -v error -y -f rawvideo -pixel_format bgra -video_size 1920x1080 -framerate 60 -i - \
  -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:v libx264 -crf 14 -preset fast -movflags +faststart out/picture.mp4
