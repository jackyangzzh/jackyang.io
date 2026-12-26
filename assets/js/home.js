import { $, $$, reduced, plain, afterPaint } from "./lib/dom.js";
import { signal } from "./lib/signal.js";
import { bindAnimation } from "./lib/playback.js";
import { timeline } from "./lib/timeline.js";

// The current navigation link follows the home sections. Projects and Writing
// still open their full indexes.
function sectionSpy() {
  const links = $$("a[data-section]");
  const sections = $$(".hd__nav [data-section]").map(a => document.getElementById(a.dataset.section)).filter(Boolean);
  let active;
  const setHere = (id) => {
    if (id === active) return;
    active = id;
    links.forEach(a => {
      if (a.dataset.section === id) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  };
  // While a click's smooth scroll is in flight, keep the clicked link active.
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
  // The wordmark scrolls back up and drops the hash without reloading.
  $$("a[href]").forEach((a) => {
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname !== location.pathname || u.hash || u.search) return;
    a.addEventListener("click", (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      setHere(null);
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
    setHere(sections.findLast(sec => sec.getBoundingClientRect().top <= y)?.id || null);
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();
}

function showreel() {
  const video = $(".cover video");
  if (!video) return;
  const links = $$(".cover__links a[data-start]");
  let current;
  function sync() {
    if (!video.duration) return;
    const time = video.currentTime;
    const index = links.findLastIndex(link => time >= Number(link.dataset.start));
    const link = links[index];
    if (link !== current) {
      current?.removeAttribute("aria-current");
      current = link;
      current.setAttribute("aria-current", "time");
    }
    const end = Number(links[index + 1]?.dataset.start) || video.duration;
    const start = Number(link.dataset.start);
    link.style.setProperty("--progress", (time - start) / (end - start));
  }
  // timeupdate can lag a cut by a quarter second. Follow presented frames.
  if (video.requestVideoFrameCallback) {
    video.requestVideoFrameCallback(function frame() {
      sync();
      video.requestVideoFrameCallback(frame);
    });
  } else {
    video.addEventListener("timeupdate", sync);
  }
  video.addEventListener("emptied", () => {
    current?.removeAttribute("aria-current");
    current = null;
  });
  video.addEventListener("seeked", sync);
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

bindAnimation();
showreel();
localTime();
afterPaint(() => {
  sectionSpy();
  signal();
  timeline();
});
