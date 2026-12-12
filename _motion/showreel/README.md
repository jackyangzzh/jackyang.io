# Jack Yang showreel

The 20-second reel runs for 48 beats at 144 BPM. At 60 fps each beat is exactly 25 frames. The score and picture use the same beat numbers.

| Beat | Picture |
| --- | --- |
| 0 | The gallery zooms into [Copilot in Teams](https://support.microsoft.com/en-us/teams/copilot/catch-up-on-meetings-with-microsoft-365-copilot-in-teams). Frame zero doubles as the homepage poster. The reel pairs [live notes](https://youtu.be/khP2mbhJf1g?t=71) with a [Word draft](https://youtu.be/khP2mbhJf1g?t=52) from earlier in the same Teams demo. The prompt is condensed and the chat layout is illustrated. The attachment and cursor come from the recording. |
| 11.44 | The [fall meeting room from Ignite](https://www.youtube.com/watch?v=FZhbJZEgKQ4&t=2739s) slides up over the Copilot reply. The Mesh title settles at beat 12 (5 seconds). |
| 15.04 | [Satya Nadella presents the Mesh outfit picker at Ignite](https://youtu.be/FZhbJZEgKQ4?t=2710). The avatar changes from a sweater into a blue shirt. |
| 20 | The camera follows [two avatars talking in Mesh](https://www.youtube.com/watch?v=FZhbJZEgKQ4&t=2724s), then pulls back to show several groups in the same space. The welcome screen stays centered across the cut on beat 22. |
| 24.8 | The [Holos workshop](https://youtu.be/s3_ax616TCo?t=92) introduces a vehicle repair lesson. The camera moves through the [headset’s right lens](https://youtu.be/s3_ax616TCo?t=81) as a tracked hand [enlarges the lesson](https://youtu.be/s3_ax616TCo?t=89). [Both hands grasp an air filter](https://youtu.be/s3_ax616TCo?t=115) and lower it toward the engine. The [AFWERX award graphic from Holos](https://www.holos.io/announcements/holos-awarded-750-000-sbir-phase-ii-contract-from-u-s-air-force) appears over the same shot. |
| 36.8 | Four [press mastheads](../../_projects/fakehaul.md#press-coverage) appear above the phones. The camera moves from the headphones to the $42.59 checkout slider. |
| 42.02 | The charge screen opens from the slider. The amount hits $0.00 on beat 43. On beat 44.76 the camera pulls back into the gallery, where the parcel opens to reveal the same headphones. |

The titles hold still for at least 76 master frames (38 web frames). Count only the settled type, excluding the camera move, entrance and exit. The FakeHaul title gets an extra 13 frames for the press logos to enter.

| Title | Steady from (s) | Until (s) |
| --- | ---: | ---: |
| Copilot | 0.43 | 1.70 |
| Mesh | 5.00 | 6.27 |
| Holos | 10.33 | 11.60 |
| FakeHaul | 15.33 | 16.82 |
| All four press logos | 15.55 | 16.82 |

The notes settle at beat 4.64 and stay unobstructed until the prompt enters on beat 8.24. The Holos lesson fills the frame at beat 28.48 (11.87 seconds). The cut to the air filter lands at beat 31.2 (13 seconds). The award enters at beat 33.98 (14.16 seconds). The gallery uses beats −3.96 through 1.04 so the camera keeps moving across zero. The soundtrack wraps note tails and stereo reflections to the start of the buffer.

Fast moves combine samples across half a frame. At rest, the renderer uses a single sample for sharp text. The Holos recording repeats frames as the camera moves. For the workshop shots, `prepare.sh` removes duplicates and interpolates the motion at 60 fps. If the crop changes, check that the hand reaches the green resize handle as the lens clears the frame, both hands meet the filter and the broadcast footer stays out of frame.

The Mesh pullback uses frames 001–032 and 041–129 of `space` from the keynote. Frames 033–040 contain a broadcast dissolve. Check master frames 549 and 550 (9.15 and 9.17 seconds) for the alignment of the welcome screen and the absence of overlapping avatars.

## Render locally

Run `./render.sh` in this directory with the repository’s npm dependencies, Chrome, FFmpeg with libx264 and libsvtav1, and cwebp installed. The demos stay in `../full-stop/media/src`. See `../full-stop/extract.sh` for the sources. The app windows and phones use WebGL 2 in Chrome (`glass.js`).

The following source files live alongside the other local originals in `../full-stop/media/src`. The site ships the finished animations and posters.

- `catchup.mp4` is the [1080p recording](https://videoencodingpublic-hgeaeyeba8gycee3.b01.azurefd.net/public-89f69bcf-6d37-4d98-9974-cabff47db517/Catchup_on_meetings_Approved_1749048216041_1920x1080.mp4) from Microsoft Support’s *Catch up on meetings with Copilot*. The toolbar shot at 7.25 seconds is cropped and graded for dark mode.
- `copilot.png` is a transparent raster of the [Microsoft Support icon](https://support.microsoft.com/images/copilot-banner-logo.svg).
- The press marks are transparent PNGs with light lettering for dark footage. The originals are [nyt.png](https://upload.wikimedia.org/wikipedia/commons/5/58/NewYorkTimes.svg), [BBC.png](https://upload.wikimedia.org/wikipedia/commons/4/41/BBC_Logo_2021.svg), [fast.png](https://upload.wikimedia.org/wikipedia/commons/8/8c/FC_logo_transparent.png) and [Digital_Trends.png](https://upload.wikimedia.org/wikipedia/commons/f/f0/Digital_Trends_logo.svg).
- `holos-award.png` is the Holos announcement at 1410 × 900 CSS pixels at 2× scale, with the article heading 168 CSS pixels from the top. The crop keeps the complete award graphic.
- `hault/` contains 60 fps Chrome recordings from the local `vibe-coded/hault` production build at `0946018b`, in dark mode. The 1200×2220 clips are `store.mp4` (home feed scroll), `product.mp4` (PulseWave headphones, Black, second photo, Add to cart) and `order.mp4` (slide to place the order, countdown and confetti). The app reaches zero at frame 166 of `order.mp4`. For `unbox.mp4`, the demo advances the local order to delivery as in Hault’s `scripts/capture-app-tour.mjs`, then records the tape pull and product reveal at 2700×2258.

To review individual frames before exporting, run these commands. Marks are in seconds.

```sh
./prepare.sh
node ../full-stop/render.mjs --film showreel --stills --marks 0,0.03,0.45,0.82,1.53,1.70,1.95,2.82,3.41,3.96,4.22,4.77,4.88,5.02,5.75,6.25,6.55,7.85,8.05,8.33,8.51,8.86,9.12,9.54,9.87,10.06,10.13,10.22,10.36,10.64,11.12,11.42,11.58,11.72,11.90,12.46,12.84,13,13.10,13.71,14.13,14.67,15.35,15.58,16.78,17.62,18.18,18.26,18.36,18.60,18.74,19.96
```

The scored master is `out/Jack-Yang-Showreel.mp4`. The homepage uses silent videos under `assets/video/jack-yang-showreel.*`. To rebuild the soundtrack and exports from an existing picture, run `./export.sh`.

Run `./fakehaul.sh` to rebuild the [FakeHaul case study](../../_projects/fakehaul.md) and its first-frame poster. The 15-second loop uses a separate set of 1200×2220 Chrome recordings under `hault/daily/` (`store`, `spin`, `product`, `cart`, `order` and `unbox`, each a 60 fps MP4). The wheel awards 50% off, bringing the order to $21.29 after tax. The app charges $0.00. Four press mastheads stay in view as the camera moves from the open parcel back to the storefront across the loop.

Both pages play silent inline video while visible. Phones and other small or touch screens use a 768×432 H.264 MP4 at 60 fps. Desktop browsers use the full-size MP4 or, for the showreel, the smaller AV1 WebM when supported. The AVIF and GIF exports remain available as standalone downloads.

Reduced motion keeps the WebP poster until Play. A manual pause holds the current frame across scrolling and tab switches. Without JavaScript the browser provides playback controls.

## Verify

Run `npm test` from the repository root for the production build and motion and navigation tests. From this directory, decode each file through the last frame and inspect the stream counts.

```sh
files=(out/Jack-Yang-Showreel.mp4 ../../assets/video/jack-yang-showreel{.mp4,-mobile.mp4,.webm,.avif,.gif} ../../assets/video/fakehaul/checkout{.mp4,-mobile.mp4,.avif,.gif})
for file in "${files[@]}"; do
  ffmpeg -v error -xerror -i "$file" -map 0 -f null - || exit 1
  ffprobe -v error -count_packets -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_packets,duration -of csv "$file"
done
node check-loop.mjs "${files[@]}"
```

The 1920×1080 master has 1,200 frames and stereo AAC. The mobile showreel has 1,200 frames and the 1600×900 videos have 600 each. Both FakeHaul videos have 900 frames. The 1280×720 AVIF sequences have 600 frames for the showreel and 900 for FakeHaul. The 576×324 GIFs have 300 and 225 frames respectively. The loop check tracks the Copilot title or FakeHaul storefront immediately before, across and after the join at 960×540. Each step should move left and stay within one pixel of the neighbouring steps.

### Local check on December 12, 2026

The 60 fps master opens with 300 frames of Copilot, including 90 frames of unobstructed meeting notes. The wide Ignite shot spans 130 frames including transitions. In Holos, the hand resizes the lesson for 68 full-screen frames. The filter shot then plays for 70 frames before the award enters. The contract amount appears only on the later award graphic.

All five site videos decoded in full. At 960×540, the mobile showreel moved left 2 pixels per frame through the join and the other four videos moved left 4 pixels per frame. The titles and press marks stayed steady for at least 1.25 seconds. The white broadcast footer was absent from the workshop shots.

Chrome and Safari in the iPhone simulator played both loops past the join. With reduced motion enabled in Chrome, only the stills loaded until Play.
