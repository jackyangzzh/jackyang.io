---
weight: 2
title: 'Holos'
seo_title: 'Holos — AR/VR Training Platform'
highlight:
  text: Helped secure a $750K U.S. Air Force contract
  target: outcomes
card_summary: >
  I built AR and VR training tools and helped Holos secure a $750K U.S. Air Force contract.
description: >
  I built hand interactions, multiplayer networking and 3D content tools for the Holos AR and VR training platform.
date: '2019-02-01'
end_date: '2022-05-01'
category: professional
cover:
  src: /assets/video/holos/interaction_objects-poster.webp
  alt: Tracked hands reaching for objects in a Holos training demo
image:
  # `path` is the link-preview card (JPEG: not every preview crawler reads WebP);
  # `src` is the image the page shows.
  width: 1200
  height: 675
  path: /assets/img/projects/holos-card.jpg
  src: /assets/img/projects/holos.webp
  srcset:
    - [480, /assets/img/projects/holos-480.webp]
    - [720, /assets/img/projects/holos-720.webp]
    - [960, /assets/img/projects/holos-960.webp]
    - [1440, /assets/img/projects/holos-1440.webp]
    - [2000, /assets/img/projects/holos.webp]
  alt: Holos immersive training scene with an aircraft cockpit model and interactive instruction panels
links:
  - title: Holos
    url: https://www.holos.io/
  - title: Developer tutorials (2021)
    url: https://github.com/holosinc/intro-to-dev/tree/44bc3063b1fffed7d9ef92a9bb66891bd5949c37
  - title: Primitive fitting
    url: https://github.com/holosinc/primitivefitting

---
I was an AR/VR Interaction Engineer at Holos in Madison, Wisconsin, from February 2019 to May 2022. Over those three years, we **turned one-off XR demos into a reusable training platform**. My work centered on hand interaction, multiplayer sessions, and turning raw customer 3D models into reliable training scenes.

{% include project-video.html id="s3_ax616TCo" title="Holos AR and VR training demo" %}

## Capturing what a manual leaves out

An instructor can point to an exact seam on a component or demonstrate a wrist motion that no flat manual can convey. We wanted to **capture that tacit detail directly in spatial training**.

Building a custom VR app for every procedure was too slow and depended on outside engineers. Holos combined **3D models and animation with text, images, audio, and video** inside spatial lessons, letting instructors arrange materials right around the task they were teaching—**without writing code**.

Holos's 2017 trailer, from two years before I joined, shows the kind of hand interaction the company was going for:

<figure class="tutorial-demo">
  <video src="/assets/video/holos/trailer-card-browser.webm" poster="/assets/video/holos/trailer-card-browser-poster.webp" width="600" height="338" loop muted playsinline controls preload="none" data-deferred-video aria-label="Holos's 2017 trailer showing a tracked hand operating a floating card browser and hand-based interface."></video>
  <figcaption>A tracked hand browses floating cards.</figcaption>
</figure>

<figure class="tutorial-demo">
  <video src="/assets/video/holos/trailer-spatial-interaction.webm" poster="/assets/video/holos/trailer-spatial-interaction-poster.webp" width="600" height="338" loop muted playsinline controls preload="none" data-deferred-video aria-label="Holos's 2017 trailer showing tracked hands interacting with floating content and objects in a virtual room."></video>
  <figcaption>Tracked hands move content around a virtual room.</figcaption>
</figure>

## What I built

I worked on the **shared simulation layer and networking** behind instructor and trainee sessions. Because procedures evolve, editing a lesson and running it had to live in the same loop.

- Built the **multiplayer backend** to synchronize virtual objects and interactions across connected headsets.
- Engineered **hand interaction in Unity with Leap Motion**, including gesture recognition for grabbing, placing, rotating, and operating training objects.
- Implemented **object constraints and physics** for multi-step assembly and handoffs between users.
- Created **3D import workflows** to normalize model scale, pivots, colliders, and interaction metadata.
- Connected authoring directly to the simulation runtime so **new training modules didn't require a separate app**.

## Simplifying geometry for interaction

I also helped with Holos's [**primitive-fitting tool**](https://github.com/holosinc/primitivefitting). It approximates voxelized 3D models with **spheres, cuboids, and capsules**, with conversion methods for Unity collider parameters.

The Python/PyTorch pipeline fits enabled shapes to the largest remaining connected component, selects the best candidate using an exact score, and removes covered voxels before repeating. It then restores the source model's scale and position. The tradeoff is **coverage versus geometric detail**: a simple collider is easier to work with, but a coarse fit can hide an opening or change where a hand makes contact.

{% include diagram.html
  src="/assets/img/projects/holos/01-primitive-fitting.svg"
  height="790"
  mobile="/assets/img/projects/holos/01-primitive-fitting-mobile.svg"
  mobile_height="1500"
  title="From model to collider shapes"
  alt="An OBJ model is voxelized externally. The tool fills a voxel grid, fits enabled sphere, cuboid, and capsule candidates to the largest remaining component, selects the best exact score, and removes covered voxels. It repeats until a stopping condition, restores source coordinates, and exposes Unity collider parameters."
  caption="The public fitting pipeline, from voxel input to Unity collider parameters. Shape icons are schematic."
%}

## Teaching the development workflow

In 2021, I wrote [**Unity and Leap Motion tutorials**](https://github.com/holosinc/intro-to-dev/tree/44bc3063b1fffed7d9ef92a9bb66891bd5949c37) for Project LAUNCH and HyperX students. The lessons covered hand tracking, PC VR and Oculus Quest setup, and using a **Mock HMD** to develop a scene when a student didn't have a headset.

I created these **hand-interaction demos** for the tutorial:

<figure class="tutorial-demo">
  <video src="/assets/video/holos/interaction_objects.webm" poster="/assets/video/holos/interaction_objects-poster.webp" width="600" height="338" loop muted playsinline controls preload="none" data-deferred-video aria-label="Hand-interaction demo I created in Unity: tracked hands manipulating virtual objects."></video>
  <figcaption><strong>Interaction Objects.</strong> My demo of tracked hands manipulating objects in Unity. <a href="https://github.com/holosinc/intro-to-dev/raw/44bc3063b1fffed7d9ef92a9bb66891bd5949c37/Docs/interaction_objects.gif">Original tutorial GIF ↗</a></figcaption>
</figure>

<figure class="tutorial-demo">
  <video src="/assets/video/holos/dynamic_ui.webm" poster="/assets/video/holos/dynamic_ui-poster.webp" width="600" height="338" loop muted playsinline controls preload="none" data-deferred-video aria-label="Dynamic UI demo I created in Unity: direct hand interaction with a movable interface."></video>
  <figcaption><strong>Dynamic UI.</strong> My demo of direct hand interaction with a movable interface. <a href="https://github.com/holosinc/intro-to-dev/raw/44bc3063b1fffed7d9ef92a9bb66891bd5949c37/Docs/dynamic_ui.gif">Original tutorial GIF ↗</a></figcaption>
</figure>

## Outcomes

I helped turn the early prototypes into a platform used for networked training with **enterprise and government customers**. I also worked with leadership on the product and engineering work that helped Holos secure a [**$750K U.S. Air Force SBIR Phase II contract**](https://www.sbir.gov/awards/180960) in 2019 and a place in the [**2020 Techstars Space Accelerator**](https://www.holos.io/team).

The contract's [announced scope](https://www.holos.io/announcements/holos-awarded-750-000-sbir-phase-ii-contract-from-u-s-air-force) included **F-35 maintenance and repair training** with Edwards Air Force Base's 412th Test Wing.

Headsets get most of the attention in XR, but at Holos the gap between an impressive demo and a tool people could actually train with came down to **asset cleanup, network state, and reliable input**.
