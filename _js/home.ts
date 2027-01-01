import { $, $$, afterPaint, markCurrent, plain, spy } from "./dom.ts";
import { players } from "./player.ts";
import { signal } from "./signal.ts";
import { timeline } from "./timeline.ts";

// The current navigation link follows the sections of the page.
function sections() {
  const links = $$(HTMLAnchorElement, "a[data-section]");
  const targets = $$(HTMLElement, ".hd__nav [data-section]").flatMap((a) => $$(HTMLElement, `#${a.dataset.section}`));
  const mark = (id?: string) => markCurrent(links, (link) => link.dataset.section === id);
  // While a click's smooth scroll is in flight, the clicked link stays current.
  let held = false;
  let here: string | undefined;
  const release = () => {
    held = false;
    mark(here);
  };
  const hold = (id?: string) => {
    held = true;
    mark(id);
    addEventListener("scrollend", release, { once: true });
    setTimeout(release, 1500);
  };
  spy(targets, () => innerHeight * 0.35, (i) => {
    here = targets[i]?.id;
    if (!held) mark(here);
  });
  for (const link of links) link.addEventListener("click", (e) => { if (link.hash && plain(e)) hold(link.dataset.section); });
  // The wordmark scrolls back up and drops the hash without reloading.
  $(HTMLAnchorElement, ".hd__mark").addEventListener("click", (e) => {
    if (!plain(e)) return;
    e.preventDefault();
    hold();
    history.replaceState(null, "", location.pathname);
    scrollTo({ top: 0 });
  });
}

// The showreel's links light up and fill as their project plays.
function showreel() {
  const video = $(HTMLVideoElement, ".cover video");
  const links = $$(HTMLAnchorElement, ".cover__links a");
  const starts = links.map((link) => Number(link.dataset.start));
  const sync = () => {
    const time = video.currentTime;
    const index = starts.findLastIndex((start) => time >= start);
    const start = starts[index] ?? 0;
    markCurrent(links, (_, i) => i === index, "time");
    links[index]?.style.setProperty("--progress", String((time - start) / ((starts[index + 1] ?? video.duration) - start)));
  };
  // timeupdate can lag a cut by a quarter second. Follow presented frames.
  video.requestVideoFrameCallback(function frame() {
    sync();
    video.requestVideoFrameCallback(frame);
  });
  video.addEventListener("seeked", sync);
}

function localTime() {
  const clock = $(HTMLElement, "[data-local-time]");
  const format = new Intl.DateTimeFormat("en-US", { timeZone: clock.dataset.localTime, hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  const render = () => { clock.textContent = ` ${format.format()}`; };
  setInterval(render, 30_000);
  render();
}

players();
showreel();
localTime();
afterPaint(() => {
  sections();
  signal();
  timeline();
});
