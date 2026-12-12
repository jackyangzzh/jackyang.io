#!/usr/bin/env bash
# FULL STOP — cut the source footage into 30 fps JPEG sequences.
#
# Sources (media/src, fetched with yt-dlp from the videos the site links to):
#   facilitator2.mp4  Microsoft Teams — "Turn meetings into action with Facilitator" (khP2mbhJf1g)
#   mesh.mp4          Microsoft Mesh (fSKBHOWOcSM)
#   avatars-teams.mp4 Avatars for Microsoft Teams (Pk5BVxlKL5w)
#   ignite.mp4        Microsoft Ignite keynote, 44:50–46:20 (FZhbJZEgKQ4)
#   holos.mp4         Holos pitch, Techstars (s3_ax616TCo) — slide area only
#   fakehaul.mp4      FakeHaul demo, vertical (eoxMVuF7UfM)
#
#   ./extract.sh            # all clips
set -euo pipefail
cd "$(dirname "$0")"
FF=${FFMPEG_PATH:-ffmpeg}
OUT=media/frames
HOLOS="crop=1152:640:576:200,"

# Keep native pixels. The chat artwork and the Ignite brackets use source coordinates.
# name            source         start  dur  pre-filter
CLIPS=(
  "fac-gallery    facilitator2   47.8   5.0  -"
  "fac-task       facilitator2   65.0   0.04 -"
  "mesh-space     mesh           21.4   1.8  -"
  "av-call        avatars-teams  14.0   2.0  -"
  "ign-outfit     ignite         19.6   3.2  -"
  "hol-repair     holos          62.0   1.5  $HOLOS"
  "hol-hands      holos          113.4  1.6  $HOLOS"
  "hol-750        holos          162.0  2.1  $HOLOS"
  "fh-deals       fakehaul       4.4    1.6  -"
  "fh-checkout    fakehaul       9.4    1.6  -"
  "fh-zero        fakehaul       12.3   1.6  -"
  "fh-receipt     fakehaul       18.7   2.0  -"
)

# Only include this cut's clips, even if old frame directories are still on disk.
names=()
for row in "${CLIPS[@]}"; do
  read -r name src start dur pre <<<"$row"
  [[ "$pre" == "-" ]] && pre=""
  names+=("$name")
  mkdir -p "$OUT/$name"
  rm -f "$OUT/$name"/*.jpg
  "$FF" -hide_banner -loglevel error -y -ss "$start" -t "$dur" -i "media/src/$src.mp4" \
    -vf "${pre}fps=30" -q:v 1 "$OUT/$name/%04d.jpg"
  echo "$name"
done

node - "${names[@]}" <<'JS'
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const clips = {};
for (const name of process.argv.slice(2)) {
  const dir = 'media/frames/' + name;
  const n = fs.readdirSync(dir).filter(file => file.endsWith('.jpg')).length;
  const size = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height',
    '-of', 'csv=p=0', dir + '/0001.jpg'], { encoding: 'utf8' });
  const [w, h] = size.trim().split(',').map(Number);
  clips[name] = { n, h, w };
}
fs.writeFileSync('media/clips.json', JSON.stringify(clips, null, 1) + '\n');
JS
