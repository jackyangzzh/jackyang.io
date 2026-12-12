import { $, $$, reduced, plain, afterPaint } from "./lib/dom.js";
import { signal } from "./lib/signal.js";
import { bindLoop, playbackIcons } from "./lib/playback.js";
import { timeline } from "./lib/timeline.js";

// The travelling line follows the home sections. Projects and Writing
// still open their full indexes.
function sectionSpy() {
  const links = $$("a[data-section]");
  const track = $(".hd__nav [data-track]");
  const sections = $$("[data-section]", track).map(a => document.getElementById(a.dataset.section)).filter(Boolean);
  let active;
  const setHere = (id) => {
    if (id === active) return;
    active = id;
    links.forEach(a => {
      if (a.dataset.section === id) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    track.dispatchEvent(new Event("track:update"));
  };
  // While a click's smooth scroll is in flight, the clicked item keeps the
  // line instead of the line tracking every section scrolled past.
  let locked = false;
  let lockTimer = 0;
  const unlock = () => { clearTimeout(lockTimer); locked = false; update(); };
  const lock = () => {
    locked = true;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(unlock, 1500);
    addEventListener("scrollend", unlock, { once: true });
  };
  links.filter(a => a.hash).forEach(a => a.addEventListener("click", e => {
    if (plain(e)) { setHere(a.dataset.section); lock(); }
  }));
  // Links to this very page (About, the wordmark) scroll back up and drop
  // the #hash rather than reloading the page.
  $$("a[href]").forEach((a) => {
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname !== location.pathname || u.hash || u.search) return;
    a.addEventListener("click", (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      setHere("about");
      lock();
      history.replaceState(null, "", location.pathname);
      scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" });
    });
  });
  let ticking = false;
  const update = () => {
    ticking = false;
    if (locked) return;
    const y = innerHeight * 0.35;
    setHere(sections.findLast(sec => sec.getBoundingClientRect().top <= y)?.id || "about");
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();
}

// The cover film plays muted and loops, but it is longer than five
// seconds, so it gets a pause control. Attach its source only near the
// viewport or when the visitor plays or seeks; reduced-motion visitors start it manually.
function cover() {
  const fig = $("[data-cover]");
  if (!fig) return;
  const v = $("[data-cover-video]", fig);
  const btn = $("[data-cover-toggle]", fig);
  const scrub = $("[data-cover-scrub]", fig);
  const rail = $(".cover__rail", fig);
  const clock = $(".cover__clock span", fig);
  const chapters = $$("[data-start]", fig);
  const more = $(".cover__more", fig);
  let current = chapters[0];
  let pendingSeek = null;

  function updateLink() {
    // Don't change the destination under a pointer or keyboard focus.
    if (more.matches(":focus, :hover")) return;
    more.href = current.dataset.url;
    $("span", more).textContent = "Explore " + current.firstChild.textContent.trim();
  }
  more.addEventListener("blur", updateLink);
  more.addEventListener("pointerleave", updateLink);

  const duration = () => Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 20;
  function position(seconds) {
    const percent = seconds / duration() * 100;
    rail.style.setProperty("--played", percent + "%");
    if (scrub.valueAsNumber !== Math.round(percent)) scrub.valueAsNumber = percent;
    const stamp = "00:" + String(Math.floor(seconds)).padStart(2, "0");
    if (clock.textContent !== stamp) {
      clock.textContent = stamp;
      scrub.setAttribute("aria-valuetext", stamp + " of 00:20");
    }
    const next = chapters.findLast(chapter => seconds >= Number(chapter.dataset.start));
    if (next === current) return;
    current.removeAttribute("aria-current");
    current = next;
    current.setAttribute("aria-current", "true");
    current.parentElement.style.setProperty("--chapter", chapters.indexOf(current));
    updateLink();
  }
  // Update once per decoded frame, even on a high-refresh display.
  const tick = () => {
    if (pendingSeek === null && !v.seeking) position(v.currentTime);
  };
  if (v.requestVideoFrameCallback) {
    v.requestVideoFrameCallback(function paint() {
      tick();
      v.requestVideoFrameCallback(paint);
    });
  } else v.addEventListener("timeupdate", tick);
  const sync = () => {
    tick();
    const playing = !v.paused && !v.ended;
    const action = playing ? "Pause" : "Play";
    btn.innerHTML = `${playing ? playbackIcons.pause : playbackIcons.play}<span>${action}</span>`;
    btn.setAttribute("aria-label", `${action} the cover film`);
    btn.setAttribute("aria-pressed", String(playing));
  };
  const ensureSource = () => {
    const sources = $$("source[data-src]", v);
    if (!sources.length) return;
    v.preload = "metadata";
    sources.forEach((s) => { s.src = s.dataset.src; delete s.dataset.src; });
    v.load();
  };
  const play = bindLoop(v, btn, sync, ensureSource);

  const applySeek = () => {
    if (pendingSeek === null || !v.readyState) return;
    v.currentTime = pendingSeek;
    pendingSeek = null;
  };
  const seek = seconds => {
    pendingSeek = seconds;
    position(seconds);
    ensureSource();
    applySeek();
  };
  scrub.addEventListener("input", () => seek(scrub.valueAsNumber / 100 * duration()));
  chapters.forEach(chapter => chapter.addEventListener("click", () => {
    seek(Number(chapter.dataset.start));
    if (v.paused) play();
  }));
  v.addEventListener("loadedmetadata", applySeek);
  scrub.hidden = false;
}

function localTime() {
  const clock = $("[data-local-time]");
  if (!clock || typeof Intl === "undefined") return;
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: clock.dataset.localTime,
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
    const render = () => { clock.textContent = ` · ${formatter.format()}`; };
    render();
    setInterval(render, 30000);
  } catch { /* unsupported tz */ }
}

cover();
localTime();
afterPaint(() => {
  sectionSpy();
  signal();
  timeline();
});
