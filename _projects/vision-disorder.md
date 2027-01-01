---
weight: 5
title: 'Optics Research in VR'
seo_title: 'Optics Research in VR — Color & Rivalry'
highlight:
  text: Co-authored a Journal of Optics paper
  target: journal-paper
description: >
  I studied color perception and binocular rivalry at UW–Madison by rendering separate views for each eye in Unity and SteamVR.
date: '2020-01-01'
category: research
image: 
  # `path` is the link-preview card (JPEG: not every preview crawler reads WebP);
  # `src` is the image the page shows.
  width: 854
  height: 480
  path: /assets/img/projects/kats-card.jpg
  src: /assets/img/projects/kats.webp
  srcset:
    - [480, /assets/img/projects/kats-480.webp]
    - [720, /assets/img/projects/kats-720.webp]
    - [854, /assets/img/projects/kats.webp]
  alt: VR headset displaying different color-adjusted scenes to the left and right eyes
links:
  - title: Journal paper
    url: https://doi.org/10.1088/2040-8986/abf171
  - title: Technical report
    url: /assets/files/Breaking%20Binocular%20Redundancy.pdf
  - title: GitHub
    url: https://github.com/jackyangzzh/Monocular-Vision-VR-demo

---
At UW–Madison's Kats Research Group, I built VR prototypes to study color perception and **what happens when each eye receives different visual information**. Unity and SteamVR made it possible to run both static-image and moving-object comparisons inside a consumer headset instead of custom optical bench hardware.

This work contributed to the research behind my co-authored [Journal of Optics paper](https://doi.org/10.1088/2040-8986/abf171) on converting ultraviolet images into visible light, published in 2021.
{: #journal-paper}

## Two views, one scene

I used a shared camera prefab with **separate layers, culling masks, and stereo targets** for each eye. Both eyes see the same room, but chosen images or objects reach only one of them. All three settings have to agree. The project history even has that exact mistake: `LeftEyeCanvas` sat on layer 9, the right eye's layer, until it was moved to layer 8.

<figure>
  <div class="eye-comparison">
    <div class="eye-comparison__labels"><span>Left Eye</span><span>Right Eye</span></div>
  <div class="loop"><video src="/assets/img/projects/staticRivalry.webm" loop muted playsinline controls preload="none" poster="/assets/img/projects/kats.webp" aria-label="Original static-image comparison showing the left and right eye views"></video></div>
  </div>
  <figcaption>Original static comparison. Keyboard controls select among eleven prepared images independently for each eye.</figcaption>
</figure>

{% include diagram.html
  src="/assets/img/projects/vision-disorder/01-eye-isolation.svg"
  mobile="/assets/img/projects/vision-disorder/01-eye-isolation-mobile.svg"
  mobile_height="1130"
  title="Eye isolation: layer, mask, output"
  height="850"
  alt="Three settings isolate each eye: object layer, camera culling mask, and stereo target. Shared layers 0, 1, 2, 4 and 5 appear in both views. Layer 8 appears only through the left camera with mask 311; layer 9 appears only through the right camera with mask 567."
  caption="What each eye sees comes down to the object’s layer and the camera’s mask. Naming a canvas LeftEyeCanvas doesn’t put it in the left eye."
%}

## A shared clock, different motion

For the dynamic demo, I gave **each eye its own cube** and let the operator select a movement axis. The saved scene starts with matching X-axis motion; selecting Y for the left cube produces the orthogonal comparison shown below.

<figure>
  <div class="eye-comparison">
    <div class="eye-comparison__labels"><span>Left Eye</span><span>Right Eye</span></div>
  <div class="loop"><video src="/assets/img/projects/dynamicRivalry.webm" loop muted playsinline controls preload="none" poster="/assets/img/projects/kats.webp" aria-label="Original moving-cube comparison showing different trajectories in the left and right eye views"></video></div>
  </div>
  <figcaption>Original dynamic comparison. The two eye views share a scene while their cubes move on separately selected axes.</figcaption>
</figure>

{% include diagram.html
  src="/assets/img/projects/vision-disorder/02-motion.svg"
  mobile="/assets/img/projects/vision-disorder/02-motion-mobile.svg"
  mobile_height="1260"
  title="A shared clock, two trajectories"
  height="720"
  alt="Calculated trajectories at an angular rate of one radian per second. The default left and right X motions trace the same sine wave over a 6.28-second period. A Y/X condition traces perpendicular line segments through a common origin. Blue identifies the left eye; dashed orange identifies the right."
  caption="I calculated the cube paths from the motion code using a common starting point. The plot contains no participant data."
%}

One practical takeaway: **position and phase need separate controls**. Pressing Space recenters the cubes for a single frame, but the motion resumes from the shared clock—making it impossible to cleanly restart a trial. A repeatable experiment needs explicit start, pause, and reset state.

## Color perception and the research connection

<figure>
<img src="/assets/img/projects/colorDeficiencyCover.webp" srcset="/assets/img/projects/colorDeficiencyCover-480.webp 480w, /assets/img/projects/colorDeficiencyCover-720.webp 720w, /assets/img/projects/colorDeficiencyCover.webp 831w" sizes="(min-width: 86em) 52rem, (min-width: 54em) 46rem, (min-width: 42em) 40rem, 100vw" alt="Reference and transformed images from the color vision deficiency prototype" loading="lazy" decoding="async" width="831" height="270">
<figcaption>Reference and transformed images from the color vision deficiency prototype.</figcaption>
</figure>

Alongside the rivalry demo, I explored color vision deficiency by comparing reference and transformed imagery. The journal paper describes a physical optical system, and one idea it raises is **routing converted spectral information to a single eye** so it stays distinguishable from ordinary visible light. Per-eye control in VR gave us a fast way to test that interaction in software.

The prototype controls **which stimulus each eye receives**, not what the participant actually perceives. Turning it into a formal human-subjects study would require calibrated displays, recorded responses, and a repeatable trial protocol—the next layer I would build.
