---
layout: home
title: "Software Engineer, Real-Time AI & Agents"
description: >
  Jack Yang is a software engineer at Microsoft Teams AI building real-time multimodal
  agents for Microsoft 365 Copilot. Previously at Microsoft Mesh.
# Link-preview card (1200×630): the hero headline, role and waveform.
image:
  path: /assets/img/og-card.png
  alt: "Jack Yang — Real-time AI for real conversations. Software Engineer, Microsoft Teams AI, Seattle."
twitter:
  card: summary_large_image
# Alt text for the portrait in About.
photo_alt: Jack Yang, Software Engineer at Microsoft Teams AI
redirect_from:
  - /about/

# The hero headline, one entry per line (inline Markdown allowed).
headline_lines:
  - "Real-time AI"
  - "for _real_"
  - "conversations."

# The introduction beside the photo under the headline.
intro: >
  I'm Jack Yang, a software engineer at Microsoft&nbsp;Teams&nbsp;AI.
  I work on orchestration, tool execution, context management, and multimodal
  features that help Microsoft&nbsp;365&nbsp;Copilot keep up with live conversations.

# How many projects (by weight) get a card on the home page; the rest are listed.
featured_count: 3

# Chapter boundaries in the 20-second cut (_motion/showreel/README.md).
chapters:
  - { title: Copilot,  start: 0,         url: "/#exp-teams-ai" }
  - { title: Mesh,     start: 5,         url: "/projects/mesh-avatars/" }
  - { title: Holos,    start: 10.333333, url: "/projects/holos/" }
  - { title: FakeHaul, start: 15.333333, url: "/projects/fakehaul/" }

# Quick facts beside the About text.
facts:
  - label: Now
    value: Software Engineer, Microsoft Teams AI
  - label: Before
    value: Microsoft Mesh, Holos
  - label: Studying
    value: M.S. in Computer Science (HCI), Georgia Tech
  - label: Based in
    value: Seattle

# Fig. 1 in the hero: an illustrated (not recorded) hiring sync, drawn as a
# waveform that visitors can scrub. Every line about Jack comes from
# _data/resume.yml, at the same claim level ("works on", "key contributor",
# "under review"): no invented praise. The agent stays quiet through short
# gaps and speaks only once the decision has been made and there's a real
# pause. Durations are in seconds;
# `who: agent` is drawn in the signal colour.
signal:
  title: "How an AI decides when to speak"
  label: >
    Illustration of a hiring conversation as an audio waveform. A hiring
    manager needs someone who has shipped real-time AI, and an engineering
    lead names Jack Yang, who designs when the AI speaks up in live meetings.
    Once they decide to talk to him and there's a real pause, an AI agent
    notes the decision and offers to book 30 minutes.
  caption: "In this illustrated hiring sync, the agent waits for a decision and a real pause."
  turns:
    - who: Hiring manager
      text: "We need someone who’s shipped real-time AI."
      dur: 3
    - pause: 0.2
      text: "0.2 s gap: too short to cut in"
    - who: Eng lead
      text: "Jack Yang. He designs when the AI speaks up in live meetings."
      dur: 4.2
    - pause: 0.3
      text: "0.3 s gap: still their conversation"
    - who: Hiring manager
      text: "Perfect. Let’s talk to him."
      dur: 1.8
    - pause: 0.75
      text: "0.75 s pause, decision made: the agent’s turn"
    - who: agent
      text: "Noted: talk to Jack Yang. Want me to book 30 minutes?"
      dur: 3.8
---
