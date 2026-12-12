import { $, $$, reduced, plain, afterPaint } from "./lib/dom.js";
import { signal } from "./lib/signal.js";
import { bindAnimation } from "./lib/playback.js";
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
localTime();
afterPaint(() => {
  sectionSpy();
  signal();
  timeline();
});
