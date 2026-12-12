#!/usr/bin/env bash
# Encode a silent 60 fps loop directly from the master.
set -euo pipefail
input=$1
output=$2
width=$3
crf=$4
ffmpeg -v error -y -i "$input" -an -vf "fps=60:round=up,scale=$width:-2:flags=lanczos" \
  -c:v libx264 -pix_fmt yuv420p -preset slow -crf "$crf" -g 120 -movflags +faststart "$output"
