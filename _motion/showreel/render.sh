#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
./prepare.sh
node ../full-stop/render.mjs --film showreel --crf 14 --out out/picture.mp4
./export.sh
