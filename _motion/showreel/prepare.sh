#!/usr/bin/env bash
# Original demos and sources are listed in ../full-stop/extract.sh.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
tmp=$(mktemp -d out/.clips.XXXXXX)
trap 'rm -rf "$tmp"' EXIT
src=../full-stop/media/src
clip() {
  local name=$1 file=$2 start=$3 frames=$4 filter=${5:-null}
  ffmpeg -v error -y -ss "$start" -i "$file" -vf "$filter,fps=${6:-30}" -frames:v "$frames" -q:v 1 "$tmp/$name-%03d.jpg"
  test -s "$(printf '%s/%s-%03d.jpg' "$tmp" "$name" "$frames")"
  mv "$tmp"/"$name"-*.jpg out/
}
clip sunset "$src/mesh.mp4" 48.82 32
clip studio "$src/mesh.mp4" 44.06 43
clip vr "$src/mesh.mp4" 57.58 37
clip stage "$src/ignite.mp4" 20.54 29
clip autumn "$src/ignite.mp4" 47.74 63
clip space "$src/ignite.mp4" 34.04 129
clip outfit "$src/ignite.mp4" 21.81 99
clip room "$src/ignite.mp4" 29.95 72 'crop=1824:978:48:102'
clip avatars "$src/avatars-teams.mp4" 14 51
clip grid "$src/avatars-teams.mp4" 21.2 54 'crop=1680:825:120:196'
# Grade light UI for dark mode while retaining its accent hues.
night='negate,hue=h=180:s=1.12,eq=contrast=0.92:brightness=0.04'
clip toolbar "$src/catchup.mp4" 7.25 31 "crop=640:360:1196:146,$night"
clip notes "$src/facilitator2.mp4" 71.14 118
clip call "$src/facilitator2.mp4" 47.8 80
clip draft "$src/facilitator2.mp4" 54.54 27 'crop=306:78:870:728,scale=1224:312:flags=lanczos,unsharp=11:11:0.9'
clip award "$src/holos-award.png" 0 1 'crop=2150:1110:334:610'
# Stay inside the demo pane, above the white broadcast footer at y=828.
workshop='crop=1152:640:576:184'
clip headset "$src/holos.mp4" 80.83 15 "$workshop"
# The pitch repeats VR frames unevenly. Space distinct poses at 4 or 6
# master frames each before estimating the motion between them.
poses="$workshop,mpdecimate=hi=1500:lo=700:frac=0.33,settb=1/60"
motion='minterpolate=fps=60:mc_mode=aobmc:vsbmc=1:search_param=48'
clip workshop "$src/holos.mp4" 92.0 70 "$poses,setpts=N*4,$motion" 60
clip hands "$src/holos.mp4" 114.73 95 "$poses,setpts=N*4,$motion" 60
clip lesson "$src/holos.mp4" 89.54 85 "$poses,setpts=N*6,$motion" 60
clip grab "$src/holos.mp4" 113.35 68 "$workshop"
# Live dark-mode captures from hault. The charge and slider share a recording.
clip store "$src/hault/store.mp4" 0 78 "scale=800:1480" 60
clip product "$src/hault/product.mp4" 0 130 "scale=800:1480" 60
clip order "$src/hault/order.mp4" 0 55 null 60
clip charge "$src/hault/order.mp4" 1.5 156 "crop=1200:676:0:642" 60
clip unbox "$src/hault/unbox.mp4" 0 234 "crop=2520:1416:90:610,scale=1920:1080" 60
