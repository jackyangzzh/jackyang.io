---
weight: 4
title: 'Project Virtualso'
seo_title: 'Project Virtualso — Voice AI in AR/VR'
highlight:
  text: Watch the virtual interview demo
  target: interview-demo
description: >
  Real-time conversation in AR/VR: connecting Unity, cloud speech, and character animation for interview and presentation practice.
date: '2020-01-01'
category: personal
image:
  # `path` is the link-preview card (JPEG: not every preview crawler reads WebP);
  # `src` is the image the page shows.
  path: /assets/img/projects/virtualso-card.jpg
  src: /assets/img/projects/virtualso.webp
  srcset:
    - [480, /assets/img/projects/virtualso-480.webp]
    - [720, /assets/img/projects/virtualso-720.webp]
    - [854, /assets/img/projects/virtualso.webp]
  alt: Project Virtualso interview simulation with a virtual interviewer in an office
links:
  - title: GitHub
    url: https://github.com/jackyangzzh/Project-Virtualso
  - title: Interview demo
    url: https://www.youtube.com/watch?v=I1RIFirZeaQ
  - title: Presentation demo
    url: https://www.youtube.com/watch?v=3KgdJZlMepo
---
I started Virtualso in 2020 while double-majoring in Computer Science and Communication and building in Unity. I wanted to combine both interests in **interview and presentation practice in AR/VR**. Rehearsing an answer to a wall is easy; delivering it while an interviewer waits—or a room watches—changes the pressure completely.

Getting a character to speak was only half the problem. The harder work was coordinating the microphone, cloud requests, audio playback, and animation so the person always knew **when to speak and when to wait**.

{% include project-video.html id="I1RIFirZeaQ" title="Virtualso — virtual interview demonstration" anchor=page.highlight.target %}

## Keeping Unity and speech in sync

I connected **IBM Watson Speech to Text, Assistant, and Text to Speech** in Unity 2020.3, playing replies through the character's `AudioSource`. Unity updates every frame while cloud calls finish asynchronously, so the pipeline only forwards a **final transcript** to Watson Assistant (`SimpleBot`) and queues the response for synthesis—bridging scene-wired `InputField` listeners with Unity's audio and character animation.

{% include diagram.html
  src="/assets/img/projects/virtualso/01-runtime.svg"
  height="925"
  mobile="/assets/img/projects/virtualso/01-runtime-mobile.svg"
  mobile_height="1510"
  title="The spoken interview runtime"
  alt="Unity SpeechToText, SimpleBot, and TextToSpeech exchange audio and text with three IBM Watson services. BotControl gates recognition; CharacterController maps playback and recognition state to Animator parameters."
  caption="The Unity components behind the interview: speech recognition, dialogue, synthesis, and the controls that coordinate them."
%}

## A turn is longer than an audio clip

`BotControl` pauses recognition while Assistant or TTS is busy so the interviewer doesn't hear its own reply and treat it as a new answer.

This version has a subtle bug: synthesis dequeues the last text item **before** its audio arrives, leaving both queues empty and nothing playing. `IsFinished()` checks only those three conditions, misses the in-flight synthesis request, and can reopen recognition too early.

The fix is a single turn controller tracking **dialogue pending, synthesis pending, queued speech, and playback**, treating a turn as complete only when all four are idle—with per-turn IDs to discard late callbacks after a cancel or restart.

{% include diagram.html
  src="/assets/img/projects/virtualso/02-turn-lifecycle.svg"
  height="933"
  mobile="/assets/img/projects/virtualso/02-turn-lifecycle-mobile.svg"
  mobile_height="1730"
  title="A turn is longer than an audio clip"
  alt="A final transcript goes through Assistant, a text queue, synthesis in flight, an audio queue, and playback. The existing completion check ignores in-flight synthesis, allowing recognition to resume before the reply is ready."
  caption="The critical gap is between dequeuing text and receiving audio. Empty queues do not prove that a turn has finished."
%}

## Measuring the wait

The capture loop reads a one-second, **22,050 Hz** buffer in alternating halves (~**0.5 s** per block), followed by recognition finalization, Assistant inference, synthesis, and playback. The latency that actually matters is **from the user's last word to the character's first audible reply**—measuring every stage and tracking tail turns, not just the median. Frame rate is a separate axis: a character can animate at 90 fps and still feel sluggish if its reply arrives late, so body language has to make the pause legible.

## Connecting speech to character behavior

The interviewer's `CharacterController` maps `AudioSource.isPlaying` to `isTalking` and ties `isListening` to the recognizer once playback ends, giving the speaker a visible cue of system state. Presentation practice takes a simpler route: twelve audience characters cycle through authored animations on 5–10 second random timers while a desktop texture displays slides on an in-scene monitor—alive-looking, though not reactive to speech.

{% include diagram.html
  src="/assets/img/projects/virtualso/03-animation.svg"
  height="1008"
  mobile="/assets/img/projects/virtualso/03-animation-mobile.svg"
  mobile_height="1580"
  title="What drives the animation"
  alt="The interviewer sets talking and listening Animator flags from playback and recognizer state. Twelve presentation audience components independently update randomValue to zero, one, or two on a repeating schedule."
  caption="Conversation state drives the interviewer; timers drive the audience. The object icons represent components, not a reconstructed scene layout."
%}

{% include project-video.html id="3KgdJZlMepo" title="Virtualso — presentation practice demonstration" %}

## What I learned about embodied conversation

**Voice and body need to follow the same turn state.** Supporting interruption means canceling pending synthesis, queued clips, and playback together; failed requests need a visible retry so the user isn't left waiting on a silent character; and positioned 3D audio (`spatialBlend`) has to be tested alongside headset mic routing to avoid acoustic feedback.

This is the part of the project that aged best for me. A queue that empties too early changes when the character appears to listen, and a slow reply changes how long a person hesitates before speaking again. **Whether an agent feels attentive comes down to those transitions**—the same turn-taking problem I now work on in live meetings.
