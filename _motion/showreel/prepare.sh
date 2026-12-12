#!/usr/bin/env bash
# Original demos and sources are listed in ../full-stop/extract.sh.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
src=../full-stop/media/src
clip() {
  local name=$1 file=$2 start=$3 frames=$4 filter=${5:-null}
  ffmpeg -v error -y -ss "$start" -i "$file" -vf "$filter,fps=${6:-30}" -frames:v "$frames" -q:v 1 "out/$name-%03d.jpg"
  test -s "$(printf 'out/%s-%03d.jpg' "$name" "$frames")"
}
clip sunset "$src/mesh.mp4" 48.82 37
clip studio "$src/mesh.mp4" 44.06 52
clip vr "$src/mesh.mp4" 57.58 44
clip stage "$src/ignite.mp4" 20.54 29
clip autumn "$src/ignite.mp4" 47.74 63
clip space "$src/ignite.mp4" 34.04 129
clip outfit "$src/ignite.mp4" 21.81 114
clip room "$src/ignite.mp4" 29.95 89 'crop=1824:978:48:102'
clip avatars "$src/avatars-teams.mp4" 14 60
clip grid "$src/avatars-teams.mp4" 21.2 65 'crop=1680:825:120:196'
# Grade light UI for dark mode while retaining its accent hues.
night='negate,hue=h=180:s=1.12,eq=contrast=0.92:brightness=0.04'
clip toolbar "$src/catchup.mp4" 7.25 31 "crop=640:360:1196:146,$night"
clip notes "$src/facilitator2.mp4" 71.14 118
clip call "$src/facilitator2.mp4" 47.8 120
clip draft "$src/facilitator2.mp4" 54.54 27 'crop=306:78:870:728,scale=1224:312:flags=lanczos,unsharp=11:11:0.9'
clip award "$src/holos-award.png" 0 1 'crop=2150:1110:334:610'
# Stay inside the demo pane, above the white broadcast footer at y=828.
workshop='crop=1152:640:576:184'
clip headset "$src/holos.mp4" 80.83 42 "$workshop"
clip library "$src/holos.mp4" 89.21 1 "$workshop"
# The pitch repeats VR frames unevenly. Space distinct poses at 4 or 6
# master frames each before estimating the motion between them.
poses="$workshop,mpdecimate=hi=1500:lo=700:frac=0.33,settb=1/60"
motion='minterpolate=fps=60:mc_mode=aobmc:vsbmc=1:search_param=48'
clip hands "$src/holos.mp4" 114.73 70 "$poses,setpts=N*4,$motion" 60
clip lesson "$src/holos.mp4" 89.54 147 "$poses,setpts=N*6,$motion" 60
clip objects ../../assets/video/holos/interaction_objects.webm 0.48 60 'crop=552:310:24:26'
clip grab "$src/holos.mp4" 113.35 105 "$workshop"
clip shop "$src/fakehaul.mp4" 4.90 19
clip select "$src/fakehaul.mp4" 7.94 45 "$night"
clip cart "$src/fakehaul.mp4" 9.4 72 "$night"
clip receipt "$src/fakehaul.mp4" 18.87 16 \
  'crop=428:240:82:532,negate,hue=h=189:s=1.37,eq=contrast=1.01:brightness=0.04,colorbalance=rs=-0.018:bs=0.028,scale=1712:960:flags=lanczos,unsharp=11:11:0.7'
clip search "$src/fakehaul.mp4" 2.32 60 "$night"
