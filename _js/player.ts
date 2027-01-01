import { $, $$, reduced } from "./dom.ts";

declare global {
  interface Navigator { connection?: { saveData?: boolean; downlink: number } }
}

const icon = (path: string) => `<svg class="i" width="18" height="18" viewBox="0 0 12 12" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path ${path}/></svg>`;
export const icons = {
  pause: icon('d="M3.5 2v8M8.5 2v8" stroke="currentColor" stroke-width="1.6"'),
  play: icon('d="M3.5 2.2v7.6L9.8 6z" fill="currentColor"'),
  replay: icon('d="M2.2 6a3.8 3.8 0 1 0 1.1-2.7M2.2 1.6v2.2h2.2" stroke="currentColor" stroke-width="1.4"'),
};

// Autoplay only on screen, in a visible tab, with motion allowed.
export function whileVisible(el: Element, threshold: number, start: () => void, stop: () => void) {
  let inView = false;
  const check = () => {
    if (!inView || document.hidden) stop();
    else if (!reduced.matches) start();
  };
  new IntersectionObserver((entries) => {
    inView = entries.at(-1)?.isIntersecting === true && (entries.at(-1)?.intersectionRatio ?? 0) >= threshold;
    check();
  }, { threshold }).observe(el);
  document.addEventListener("visibilitychange", check);
  reduced.addEventListener("change", () => (reduced.matches ? stop() : check()));
}

function bind(box: HTMLElement) {
  const video = $(HTMLVideoElement, "video", box);
  // A visitor's pause survives scrolling, tab switches and motion changes.
  let mode: "auto" | "stopped" | "failed" = "auto";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "loop__btn";
  box.append(button);
  video.controls = false;

  const render = () => {
    const failed = mode === "failed";
    button.classList.toggle("is-paused", video.paused);
    button.classList.toggle("is-failed", failed);
    // A decoder error can leave a frozen frame. Show the poster instead.
    box.style.backgroundImage = failed ? `url("${video.poster}")` : "";
    button.innerHTML = failed ? "Retry" : icons[video.paused ? "play" : "pause"];
    button.ariaLabel = failed ? "Retry video" : `${video.paused ? "Play" : "Pause"} animation`;
  };
  const fail = () => {
    mode = "failed";
    video.pause();
    render();
  };
  const play = () => {
    // The desktop files average 2.5 Mbps. Calling load() any earlier would bypass preload="none".
    const slow = !video.readyState && navigator.connection && (navigator.connection.saveData || navigator.connection.downlink < 2.5);
    if (slow) for (const source of $$(HTMLSourceElement, "source[media]", video)) source.removeAttribute("media");
    if (slow || mode === "failed") video.load();
    mode = "auto";
    video.play().catch((error: unknown) => (error instanceof DOMException && error.name === "NotSupportedError" ? fail() : render()));
  };
  const toggle = () => {
    if (video.paused) return play();
    mode = "stopped";
    video.pause();
  };
  // A failed <source> can leave play() pending. Let the browser try each one.
  video.addEventListener("error", (e) => { if (e.target === video || e.target === video.lastElementChild) fail(); }, true);
  for (const el of [video, button]) el.addEventListener("click", toggle);
  for (const event of ["play", "pause"]) video.addEventListener(event, render);
  whileVisible(video, 0, () => { if (mode === "auto" && video.paused) play(); }, () => video.pause());
  render();
}

export const players = () => $$(HTMLElement, ".animation, .loop").forEach(bind);
