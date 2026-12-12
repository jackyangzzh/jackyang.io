import { $, $$, esc } from "./dom.js";
import { playbackIcons, observePlayback } from "./playback.js";

function buildSegments(turns) {
  // Six seconds in all. Pauses play in real time, so their
  // labels stay true; the speech is compressed to fit what's left.
  const LENGTH = 6;
  const raw = (turn) => Number(turn.pause ?? turn.dur) || 1;
  const paused = turns.filter((x) => x.pause != null).reduce((a, x) => a + raw(x), 0);
  const spoken = turns.filter((x) => x.pause == null).reduce((a, x) => a + raw(x), 0);
  const squeeze = Math.min(1, Math.max(0.1, LENGTH - paused) / spoken);
  let elapsed = 0;
  return turns.map((x) => {
    const gap = x.pause != null;
    const dur = gap ? raw(x) : raw(x) * squeeze;
    const start = elapsed;
    elapsed += dur;
    return { who: x.who, text: x.text, gap, start, end: elapsed };
  });
}

function waveform(width, height, total, segmentAt) {
  const pitch = width < 560 ? 4.5 : 6;
  const barWidth = pitch / 2;
  const count = Math.floor(width / pitch);
  let seed = 20261018;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const bars = { human: "", agent: "", gap: "" };
  for (let i = 0; i < count; i++) {
    const seconds = ((i + 0.5) / count) * total;
    const seg = segmentAt(seconds);
    let amp = 0;
    if (!seg.gap) {
      const edge = Math.max(0, Math.min(1, (seconds - seg.start) / 0.3, (seg.end - seconds) / 0.3));
      const syllable = 0.5 + 0.5 * Math.abs(Math.sin(seconds * 4.6 + seg.start * 3));
      const phrase = 0.72 + 0.28 * Math.sin(seconds * 1.3 + seg.start);
      amp = edge * syllable * phrase * (0.42 + 0.58 * rnd());
      if (seg.who === "agent") amp *= 0.92;
    }
    // One path per colour. Round caps add half the stroke at each end.
    const length = Math.max(0, amp * height - barWidth);
    const x = (i + 0.5) * pitch;
    const group = seg.gap ? "gap" : seg.who === "agent" ? "agent" : "human";
    bars[group] += `M${x} ${((height - length) / 2).toFixed(2)}v${length.toFixed(2)}`;
  }
  return `<g fill="none" stroke="var(--ink)" stroke-width="${barWidth}" stroke-linecap="round">
    <path d="${bars.human}" opacity=".72"/>
    <path d="${bars.gap}" opacity=".38"/>
    <path d="${bars.agent}" stroke="var(--signal)"/>
  </g>`;
}

// An illustrated conversation drawn as a voice waveform. On screen it plays
// itself in real time: words arrive as they're "said", and each gap fills a
// pause meter toward the agent's turn threshold. Dragging or the keyboard
// takes over. At rest, hovering previews a line without moving the resume point.
export function signal() {
  const fig = $("[data-signal]");
  if (!fig) return;
  const stage = $("[data-signal-stage]", fig);
  const head = $("[data-signal-head]", fig);
  const time = $("[data-signal-time]", fig);
  const text = $("[data-signal-text]", fig);
  const btn = $("[data-signal-play]", fig);
  // Illustrative only: how long a gap must last before the agent may speak.
  const TURN = 0.4;
  let turns;
  try { turns = JSON.parse($("[data-signal-data]", fig).textContent); } catch { return; }
  if (!Array.isArray(turns) || !turns.length) return;

  const segments = buildSegments(turns);
  const pauses = segments.filter(s => s.gap).map(s => (s.start + s.end) / 2);
  const total = segments[segments.length - 1].end;
  const segmentAt = (seconds) => segments.find((s) => seconds >= s.start && seconds < s.end) || segments[segments.length - 1];

  // Two copies of the wave, said and unsaid, each in a sliding mask.
  const wave = document.createElement("div");
  wave.className = "signal__wave";
  wave.setAttribute("aria-hidden", "true");
  wave.innerHTML = '<div class="signal__mask"><svg focusable="false"></svg></div><div class="signal__mask"><svg class="w-rest" focusable="false"></svg></div>';
  stage.prepend(wave);
  for (const pause of pauses) {
    const stop = document.createElement("span");
    stop.className = "signal__stop";
    stop.style.left = `${pause / total * 100}%`;
    stage.append(stop);
  }
  const [maskA, maskB] = wave.children;
  const [svgA, svgB] = $$("svg", wave);

  let width = 0;
  let height = 0;
  const tx = (v) => `translateX(${v}px)`;
  // Each moving part with its offset at the start and at the end of the
  // line: the said copy is uncovered from the left as the unsaid copy is
  // covered, and the playhead rides the edge between them.
  const parts = () => [[maskA, -width, 0], [svgA, width, 0], [maskB, 0, width], [svgB, 0, -width], [head, 0, width]];
  const place = (x) => parts().forEach(([el, a, b]) => { el.style.transform = tx(a + ((b - a) * x) / width); });

  const build = () => {
    const r = stage.getBoundingClientRect();
    width = Math.round(r.width);
    height = Math.round(r.height);
    if (!width || !height) return;
    const bars = waveform(width, height, total, segmentAt);
    for (const svg of [svgA, svgB]) {
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      svg.innerHTML = bars;
    }
  };

  const stamp = (s) => {
    const m = Math.floor(s / 60);
    const sec = (s - m * 60).toFixed(1).padStart(4, "0");
    return `${String(m).padStart(2, "0")}:${sec}`;
  };

  const scheduleUrl = fig.dataset.signalSchedule || "";
  const ctaPhrase = "book 30 minutes";
  const linkify = (rawText) => {
    const safe = esc(rawText);
    if (!scheduleUrl) return safe;
    const i = safe.toLowerCase().indexOf(ctaPhrase);
    if (i < 0) return safe;
    return `${safe.slice(0, i)}<a class="signal__cta" href="${esc(scheduleUrl)}" rel="noopener">${safe.slice(i, i + ctaPhrase.length)}</a>${safe.slice(i + ctaPhrase.length)}`;
  };
  const said = (seg) => `<b>${esc(seg.who === "agent" ? "Agent" : seg.who)}</b>“${seg.who === "agent" ? linkify(seg.text) : esc(seg.text)}”`;
  const METER = '<span class="signal__meter"><i></i></span>';
  const paint = (el, seg) => {
    if (!seg) {
      el.className = "signal__text";
      el.textContent = text.dataset.default;
    } else if (seg.gap) {
      const len = seg.end - seg.start;
      el.className = `signal__text is-gap${len >= TURN ? " is-over" : ""}`;
      el.innerHTML = `<span class="signal__meter" style="--p:${Math.min(1, len / TURN)}"><i></i></span>${esc(seg.text || "Pause")}`;
    } else {
      el.className = `signal__text${seg.who === "agent" ? " is-agent" : ""}`;
      el.innerHTML = said(seg);
    }
  };
  let cur = null;
  const caption = (seg) => {
    if (seg === cur) return;
    cur = seg;
    fig.classList.toggle("is-agent", seg?.who === "agent" || (seg?.gap && seg.end - seg.start >= TURN));
    paint(text, seg);
    stage.setAttribute("aria-valuetext", !seg ? text.dataset.default : seg.gap ? seg.text || "Pause" : `${seg.who === "agent" ? "Agent" : seg.who}: ${seg.text}`);
  };
  // Live caption: words stream in as the line is spoken, then the line stays
  // through the gap after it, where a meter fills toward the turn threshold.
  // The whole line is laid out up front (unsaid words transparent), so
  // nothing reflows as the words arrive.
  let liveLine = null;
  let wordEls = [];
  let shown = 0;
  const liveCaption = (seg, seconds) => {
    cur = undefined;
    const line = seg.gap ? segments[segments.indexOf(seg) - 1] : seg;
    if (line !== liveLine) {
      fig.classList.toggle("is-agent", line.who === "agent");
      liveLine = line;
      shown = 0;
      const ws = line.text.split(" ");
      const last = ws.length - 1;
      text.className = `signal__text is-live${line.who === "agent" ? " is-agent" : ""}`;
      let ctaStart = -1;
      let ctaEnd = -1;
      if (line.who === "agent" && scheduleUrl) {
        const phraseWords = ctaPhrase.split(" ");
        for (let i = 0; i <= ws.length - phraseWords.length; i++) {
          const match = phraseWords.every((pw, j) => ws[i + j].toLowerCase().replace(/[^a-z0-9]/g, "") === pw);
          if (match) { ctaStart = i; ctaEnd = i + phraseWords.length - 1; break; }
        }
      }
      const rendered = ws.map((w, i) => {
        const span = `<span class="w">${i ? "" : "“"}${esc(w)}${i === last ? "”" : ""}</span>`;
        if (i === ctaStart && i === ctaEnd) return `<a class="signal__cta" href="${esc(scheduleUrl)}" rel="noopener">${span}</a>`;
        if (i === ctaStart) return `<a class="signal__cta" href="${esc(scheduleUrl)}" rel="noopener">${span}`;
        if (i === ctaEnd) return `${span}</a>`;
        return span;
      }).join(" ");
      text.innerHTML = `<b>${esc(line.who === "agent" ? "Agent" : line.who)}</b>${rendered}${METER}`;
      wordEls = $$(".w", text);
    }
    // Words land across the first 70% of the line: quick, like speech.
    const n = seg.gap ? wordEls.length : Math.ceil((wordEls.length * (seconds - seg.start)) / ((seg.end - seg.start) * 0.7));
    for (; shown < Math.min(n, wordEls.length); shown++) wordEls[shown].classList.add("is-said");
    if (!seg.gap) return;
    const elapsed = seconds - seg.start;
    text.classList.add("is-wait");
    text.classList.toggle("is-over", elapsed >= TURN);
    fig.classList.toggle("is-agent", elapsed >= TURN);
    text.lastChild.style.setProperty("--p", Math.min(1, elapsed / TURN).toFixed(3));
  };
  // Reserve the height of the longest line at this width, so scrubbing
  // never moves the page below the figure.
  const fitCaption = () => {
    // Measure all variants in one layout, including the live pause meter.
    const captionWidth = text.getBoundingClientRect().width;
    const probes = [];
    for (const seg of [null, ...segments]) {
      const probe = document.createElement("span");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;width:${captionWidth}px`;
      paint(probe, seg);
      probes.push(probe);
      if (seg && !seg.gap) {
        const live = probe.cloneNode(true);
        live.classList.add("is-live");
        live.insertAdjacentHTML("beforeend", METER);
        probes.push(live);
      }
    }
    text.parentNode.append(...probes);
    const max = Math.max(...probes.map(el => el.getBoundingClientRect().height));
    probes.forEach(el => el.remove());
    text.style.minHeight = `${Math.ceil(max)}px`;
  };

  // During playback (`live`) the wave and playhead are already moving as
  // animations; this then only keeps the timestamp and caption in step.
  const show = (x, live) => {
    if (!width) return;
    x = Math.max(0, Math.min(width, x));
    if (!live) place(x);
    const seconds = (x / width) * total;
    const label = stamp(seconds);
    if (time.textContent !== label) time.textContent = label;
    time.style.transform = x < 32 ? "translate(0, -6px)" : x > width - 32 ? "translate(-100%, -6px)" : "translate(-50%, -6px)";
    if (live !== undefined) return liveCaption(segmentAt(live), live);
    stage.setAttribute("aria-valuenow", seconds.toFixed(1));
    caption(segmentAt(Math.min(seconds, total - 0.001)));
  };
  const reset = () => {
    if (state === "playing") return;
    if (state === "paused") return show(playhead / total * width);
    fig.classList.remove("is-scrub", "is-agent");
    if (width) {
      place(width);
      time.style.transform = "translate(-100%, -6px)";
    }
    caption(null);
  };

  /* Playback */
  // One state, mirrored to data-state so CSS, tests and agents can read it:
  // idle -> playing <-> paused | held -> ended -> (Replay) playing.
  // "held" is a pause the visitor didn't ask for: off screen or tab hidden.
  let state = "idle";
  fig.dataset.state = state;
  const go = (next) => { state = next; fig.dataset.state = next; setBtn(); };
  let playhead = 0;
  let from = 0;
  let animations = [];
  let playbackFrame = 0;
  let doneTimer = 0;
  const setBtn = () => {
    const [k, label] = state === "playing" ? ["pause", "Pause"] : state === "ended" ? ["replay", "Replay"] : ["play", playhead > 0 ? "Resume" : "Play"];
    btn.innerHTML = `${playbackIcons[k]}<span>${label}</span>`;
    btn.setAttribute("aria-label", `${label} the illustrated conversation`);
  };
  // The animations are the clock: they run off the main thread, and each
  // frame here reads how far they have got.
  const sync = () => {
    if (animations.length) playhead = Math.min(total, from + (animations[0].currentTime || 0) / 1000);
  };
  const frame = () => {
    if (state !== "playing") return;
    sync();
    if (playhead >= total) return finish();
    show((playhead / total) * width, playhead);
    playbackFrame = requestAnimationFrame(frame);
  };
  const halt = () => {
    sync();
    animations.forEach(animation => animation.cancel());
    animations = [];
  };
  const play = () => {
    clearTimeout(doneTimer);
    halt();
    if (state === "ended") playhead = 0;
    liveLine = null;
    fig.classList.add("is-scrub");
    from = playhead;
    const timing = { duration: (total - playhead) * 1000, easing: "linear", fill: "forwards" };
    animations = parts().map(([el, a, b]) => el.animate({ transform: [tx(a + ((b - a) * playhead) / total), tx(b)] }, timing));
    cancelAnimationFrame(playbackFrame);
    playbackFrame = requestAnimationFrame(frame);
    go("playing");
  };
  const stop = (next) => {
    cancelAnimationFrame(playbackFrame);
    halt();
    place((playhead / total) * width);
    go(next);
    if (next === "paused") show(playhead / total * width);
  };
  const finish = () => {
    stop("ended");
    // Rest on the last line a moment, then hand the figure back (unless the
    // visitor is hovering the figure, e.g. to click "book 30 minutes").
    doneTimer = setTimeout(() => {
      if (state !== "playing" && !stage.matches(":focus-visible") && !fig.matches(":hover")) reset();
    }, 3200);
  };
  fig.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse" && state === "ended" && !stage.matches(":focus-visible")) reset();
  });
  // Any direct handling of the figure takes over from playback.
  const takeOver = () => { clearTimeout(doneTimer); if (state === "playing" || state === "held") stop("paused"); };

  const seek = (seconds) => {
    takeOver();
    const atStart = playhead === 0;
    playhead = Math.max(0, Math.min(seconds, total));
    const next = playhead === total ? "ended" : "paused";
    if (state !== next || atStart !== (playhead === 0)) go(next);
    fig.classList.add("is-scrub");
    show(playhead / total * width);
  };
  const move = (e) => {
    const x = e.clientX - stage.getBoundingClientRect().left;
    const seconds = x / width * total;
    const radius = e.pointerType === "mouse" ? 8 : 14;
    const snapped = pauses.find(pause => Math.abs(pause - seconds) * width / total <= radius) ?? seconds;
    if (stage.hasPointerCapture(e.pointerId)) {
      seek(snapped);
    } else if (e.pointerType === "mouse" && state !== "playing" && !stage.matches(":focus-visible")) {
      fig.classList.add("is-scrub");
      show(snapped / total * width);
    }
  };
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    stage.setPointerCapture(e.pointerId);
    move(e);
  });
  stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !stage.matches(":focus-visible")) reset(); });
  // Touch keeps the last line on screen after the finger lifts, so it can be read.

  // Keyboard: a slider that steps one turn (or pause) at a time.
  stage.removeAttribute("aria-hidden");
  stage.tabIndex = 0;
  stage.setAttribute("role", "slider");
  stage.setAttribute("aria-valuemin", "0");
  stage.setAttribute("aria-valuemax", total.toFixed(1));
  stage.setAttribute("aria-valuenow", "0");
  const goTo = (i) => {
    const s = segments[Math.max(0, Math.min(segments.length - 1, i))];
    seek((s.start + s.end) / 2);
  };
  stage.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, PageDown: 3, ArrowLeft: -1, ArrowUp: -1, PageUp: -3 }[e.key];
    if (step) goTo(segments.indexOf(segmentAt(playhead)) + step);
    else if (e.key === "Home") goTo(0);
    else if (e.key === "End") goTo(segments.length - 1);
    else return;
    e.preventDefault();
  });
  stage.addEventListener("focus", () => { if (stage.matches(":focus-visible")) seek(playhead); });
  stage.addEventListener("blur", reset);

  btn.hidden = false;
  setBtn();
  build();
  reset();
  fitCaption();
  if (document.fonts.status === "loading") document.fonts.ready.then(fitCaption);
  let rt = 0;
  // The observer reports once on observe(); the stage was just built at that size.
  new ResizeObserver(([en]) => {
    if (Math.round(en.contentRect.width) === width && Math.round(en.contentRect.height) === height) return;
    cancelAnimationFrame(rt);
    // The animations hold pixel offsets, so playback restarts at the new width.
    rt = requestAnimationFrame(() => {
      const on = state === "playing";
      if (on) stop("held");
      build();
      if (on) play(); else reset();
      fitCaption();
    });
  }).observe(stage);

  btn.addEventListener("click", () => { if (state === "playing") stop("paused"); else play(); });
  // Plays by itself once, when on screen; never under reduced motion.
  // Leaving the screen or hiding the tab holds it; coming back resumes.
  let startTimer;
  observePlayback(fig, allowed => {
    clearTimeout(startTimer);
    if (!allowed) {
      if (state === "playing") stop("held");
    } else if (state === "held") play();
    else if (state === "idle") {
      // If the visitor scrolled past or switched tabs during the delay, hold
      // the first play for their return instead of playing it unseen.
      startTimer = setTimeout(() => {
        if (state === "idle" && !fig.matches(":hover") && document.activeElement !== stage) play();
      }, 900);
    }
  }, 0.6);
}
