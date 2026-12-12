#!/usr/bin/env bash
# The case study follows one discounted order through delivery.
set -euo pipefail
cd "$(dirname "$0")"
target=../../assets/video/fakehaul
mkdir -p "$target" out
for clip in store spin product cart order unbox; do
  ffmpeg -v error -y -i "../full-stop/media/src/hault/daily/$clip.mp4" -q:v 1 "out/demo-$clip-%03d.jpg"
done
node ../full-stop/render.mjs --film showreel --cut fakehaul --dur 15 --fps 60 \
  --w 1280 --h 720 --crf 15 --out out/checkout.mp4
ffmpeg -v error -y -i out/checkout.mp4 -frames:v 1 out/checkout.png
cwebp -quiet -q 88 out/checkout.png -o "$target/checkout.webp"
./encode-loop.sh out/checkout.mp4 "$target/checkout-mobile.mp4" 768 25
./encode-loop.sh out/checkout.mp4 "$target/checkout.mp4" 1280 24
./images.sh out/checkout.mp4 "$target/checkout"
