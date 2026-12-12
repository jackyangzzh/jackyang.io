# Jack Yang showreel

The 20-second reel runs for 48 beats at 144 BPM. At 60 fps each beat is exactly 25 frames. The score and picture use the same beat numbers.

| Beat | Picture |
| --- | --- |
| 0 | The gallery zooms into [Copilot in Teams](https://support.microsoft.com/en-us/teams/copilot/catch-up-on-meetings-with-microsoft-365-copilot-in-teams). Frame zero doubles as the homepage poster. The reel pairs [live notes](https://youtu.be/khP2mbhJf1g?t=71) with a [Word draft](https://youtu.be/khP2mbhJf1g?t=52) from earlier in the same Teams demo. The prompt is condensed and the chat layout is illustrated. The attachment and cursor come from the recording. |
| 11.44 | The [fall meeting room from Ignite](https://www.youtube.com/watch?v=FZhbJZEgKQ4&t=2739s) slides up over the Copilot reply. The Mesh title settles at beat 12 (5 seconds). |
| 15.04 | [Satya Nadella presents the Mesh outfit picker at Ignite](https://youtu.be/FZhbJZEgKQ4?t=2710). The avatar changes from a sweater into a blue shirt. |
| 20 | The camera follows [two avatars talking in Mesh](https://www.youtube.com/watch?v=FZhbJZEgKQ4&t=2724s), then pulls back to show several groups in the same space. The welcome screen stays centered across the cut on beat 22. |
| 24.8 | [Two tracked hands grasp a part](https://youtu.be/s3_ax616TCo?t=115) in the Holos workshop. The camera moves through the [headset’s right lens](https://youtu.be/s3_ax616TCo?t=81) into the VR library. A hand enlarges a [vehicle repair training card](https://youtu.be/s3_ax616TCo?t=89) from the collection. The [AFWERX award graphic from Holos](https://www.holos.io/announcements/holos-awarded-750-000-sbir-phase-ii-contract-from-u-s-air-force) appears over the same shot. |
| 36.8 | Four [press mastheads](../../_projects/fakehaul.md#press-coverage) appear over the phones. The [FakeHaul demo](https://youtu.be/eoxMVuF7UfM?t=8) shows item selection and checkout. |
| 43.6 | The [receipt](https://youtu.be/eoxMVuF7UfM?t=19) opens from the payment slider. The $241.50 total is crossed out and stamped $0.00. At beat 44.76 the camera pulls back into the gallery. |

The titles hold still for at least 76 master frames (38 web frames). Count only the settled type, excluding the camera move, entrance and exit. The FakeHaul title gets an extra 13 frames for the press logos to enter.

| Title | Steady from (s) | Until (s) |
| --- | ---: | ---: |
| Copilot | 0.43 | 1.70 |
| Mesh | 5.00 | 6.27 |
| Holos | 10.33 | 11.60 |
| FakeHaul | 15.33 | 16.82 |
| All four press logos | 15.55 | 16.82 |

The notes settle at beat 4.64 and stay unobstructed until the prompt enters on beat 8.24. The collection fills the frame at beat 28.48 (11.87 seconds). The training card opens from beat 30.96 to 31.44. The hand enlarges the card unobstructed until the award enters at beat 33.98 (13.10–14.16 seconds). The gallery uses beats −3.96 through 1.04 so the camera keeps moving across zero. The soundtrack wraps note tails and stereo reflections to the start of the buffer.

Fast moves combine samples across half a frame. At rest, the renderer uses a single sample for sharp text. The Holos recording repeats frames as the camera moves. For the hands and training card, `prepare.sh` removes duplicates and interpolates the motion at 60 fps. The camera pushes into a fully loaded collection frame from 89.21 seconds. If the crop changes, check that the training card opens over the fourth thumbnail and the broadcast footer stays out of frame.

The Mesh pullback uses frames 001–032 and 041–129 of `space` from the keynote. Frames 033–040 contain a broadcast dissolve. Check master frames 549 and 550 (9.15 and 9.17 seconds) for the alignment of the welcome screen and the absence of overlapping avatars.

## Render locally

Run `./render.sh` in this directory with the repository’s npm dependencies, Chrome, FFmpeg with libx264 and libsvtav1, and cwebp installed. The gallery uses the project page’s [Interaction Objects video](../../assets/video/holos/interaction_objects.webm). The other demos stay in `../full-stop/media/src`. See `../full-stop/extract.sh` for the sources. The app windows and phones use WebGL 2 in Chrome (`glass.js`).

The following source files live alongside the other local originals in `../full-stop/media/src`. Only the finished silent encodes and poster ship with the site.

- `catchup.mp4` is the [1080p recording](https://videoencodingpublic-hgeaeyeba8gycee3.b01.azurefd.net/public-89f69bcf-6d37-4d98-9974-cabff47db517/Catchup_on_meetings_Approved_1749048216041_1920x1080.mp4) from Microsoft Support’s *Catch up on meetings with Copilot*. The toolbar shot at 7.25 seconds is cropped and graded for dark mode.
- `copilot.png` is a transparent raster of the [Microsoft Support icon](https://support.microsoft.com/images/copilot-banner-logo.svg).
- The press marks are transparent PNGs with light lettering for dark footage. The originals are [nyt.png](https://upload.wikimedia.org/wikipedia/commons/5/58/NewYorkTimes.svg), [BBC.png](https://upload.wikimedia.org/wikipedia/commons/4/41/BBC_Logo_2021.svg), [fast.png](https://upload.wikimedia.org/wikipedia/commons/8/8c/FC_logo_transparent.png) and [Digital_Trends.png](https://upload.wikimedia.org/wikipedia/commons/f/f0/Digital_Trends_logo.svg).
- `holos-award.png` is the Holos announcement at 1410 × 900 CSS pixels at 2× scale, with the article heading 168 CSS pixels from the top. The crop keeps the complete award graphic.

To review individual frames before exporting, run these commands. Marks are in seconds.

```sh
./prepare.sh
node ../full-stop/render.mjs --film showreel --stills --marks 0,0.03,0.45,0.82,1.53,1.70,1.95,2.82,3.41,3.96,4.22,4.77,4.88,5.02,5.75,6.25,6.55,7.85,8.05,8.33,8.51,8.86,9.12,9.54,9.87,10.06,10.13,10.22,10.36,10.64,11.12,11.42,11.58,11.72,11.90,12.46,12.84,13,13.10,13.71,14.13,14.67,15.35,15.58,16.78,17.62,18.18,18.26,18.36,18.60,18.74,19.96
```

The scored master is `out/Jack-Yang-Showreel.mp4`. The homepage uses the silent MP4, WebM and WebP poster under `assets/video/jack-yang-showreel.*`. To rebuild the soundtrack and exports from an existing picture, run `./export.sh`.

## Verify

Run `npm test` from the repository root for the production build and player interaction tests. From this directory, decode each file through the last frame and inspect the stream counts.

```sh
for file in out/Jack-Yang-Showreel.mp4 ../../assets/video/jack-yang-showreel.{mp4,webm}; do
  ffmpeg -v error -xerror -i "$file" -f null - || exit 1
  ffprobe -v error -count_packets -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_packets:format=duration "$file"
done
node check-loop.mjs out/Jack-Yang-Showreel.mp4 ../../assets/video/jack-yang-showreel.{mp4,webm}
```

Expect 1,200 frames with stereo AAC on the 1920×1080 master and 600 silent frames on each 1600×900 web file. The loop check tracks the Copilot title immediately before, across and after the join at 960×540. Each step should move left and stay within one pixel of the neighbouring steps.

### Local check on December 12, 2026

The 60 fps master opens with 300 frames of Copilot, including 90 frames of unobstructed meeting notes. The wide Ignite shot spans 130 frames including transitions. The Holos collection fills 62 frames. The training card stays clear for 64 master frames (32 web frames). The contract amount appears only on the later award graphic.

All three exports decoded in full. At 960×540 the gallery moved left 2 pixels per frame in the master and 4 in both web files before, across and after the join. The titles and press marks stayed steady for at least 1.25 seconds. The white footer was absent from the collection in all three exports. The production build and site tests passed. Layouts were checked at 320, 390 and 1366 pixels wide.

Chrome played all 1,200 master frames without drops. Over two loops, Chrome reported zero drops in 1,209 frames for MP4. WebM dropped 78 of 1,209 frames on the first run and zero of 1,209 in an isolated repeat. No media or page errors occurred. Scrubbing to 12 positions at each width selected the correct chapter throughout.
