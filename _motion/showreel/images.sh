#!/usr/bin/env bash
# Animated AVIF for current browsers and a portable GIF fallback.
set -euo pipefail
input=$1
target=$2
ffmpeg -v error -y -i "$input" -vf 'scale=1280:720:flags=lanczos' \
  -c:v libsvtav1 -preset 6 -crf 34 -g 60 -loop 0 "$target.avif"
ffmpeg -v error -y -i "$input" -filter_complex \
  'fps=15:round=up,scale=576:324:flags=lanczos,split[a][b];[a]palettegen=stats_mode=single[p];[b][p]paletteuse=new=1:dither=bayer:bayer_scale=4' \
  -loop 0 "$target.gif"
