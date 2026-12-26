#!/usr/bin/env bash
# Tile ./stills into review sheets: 3 columns, 4 rows, in time order.
set -euo pipefail
cd "$(dirname "$0")/stills"
shopt -s nullglob
files=(t*.jpg)
(( ${#files[@]} )) || { echo "No stills found" >&2; exit 1; }
tmp=$(mktemp -d .sheets.XXXXXX)
trap 'rm -rf "$tmp"' EXIT

# Normalize mixed render sizes first. A resolution change resets FFmpeg's tile filter.
printf '%s\n' "${files[@]}" | LC_ALL=C sort -t t -k2,2n | while read -r file; do
  cat "$file"
done | ffmpeg -v error -xerror -f image2pipe -c:v mjpeg -i - \
  -vf scale=640:360 -pix_fmt yuvj420p -f rawvideo - |
  ffmpeg -v error -xerror -f rawvideo -pixel_format yuvj420p -video_size 640x360 -i - \
    -vf 'tile=3x4:padding=6:margin=3:color=0x333333' -q:v 2 "$tmp/sheet-%d.jpg"

sheets=("$tmp"/sheet-*.jpg)
(( ${#sheets[@]} == (${#files[@]} + 11) / 12 )) || exit 1
mv "${sheets[@]}" .
for sheet in sheet-*.jpg; do
  if [[ $sheet =~ ^sheet-([1-9][0-9]*)\.jpg$ ]] && (( BASH_REMATCH[1] > ${#sheets[@]} )); then
    rm "$sheet"
  fi
done
printf '%s\n' "${sheets[@]##*/}"
