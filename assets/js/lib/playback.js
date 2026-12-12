import { reduced } from "./dom.js";

// The waveform and videos share the same limits on automatic playback.
export function observePlayback(element, update, threshold = 0) {
  let inView = false;
  const check = () => update(inView && !document.hidden && !reduced.matches);
  new IntersectionObserver(entries => {
    const entry = entries.at(-1);
    inView = entry.isIntersecting && entry.intersectionRatio >= threshold;
    check();
  }, { threshold }).observe(element);
  document.addEventListener("visibilitychange", check);
  reduced.addEventListener("change", check);
}

// A visitor's pause survives scrolling, tab switches and motion changes.
export function bindLoop(video, button, sync, prepare) {
  let held = false;
  function play() {
    held = false;
    prepare?.();
    video.play().catch(sync);
  }
  function toggle() {
    if (video.paused) return play();
    held = true;
    video.pause();
  }
  observePlayback(video, allowed => {
    if (!allowed && !video.paused) video.pause();
    if (allowed && !held && video.paused && video.dataset.autoplay === "true") play();
  });
  video.addEventListener("click", toggle);
  button.addEventListener("click", toggle);
  video.addEventListener("play", sync);
  video.addEventListener("pause", sync);
  sync();
  return play;
}

export const playbackIcons = {
  pause: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2v8M8.5 2v8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  play: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.2v7.6L9.8 6z" fill="currentColor"/></svg>',
  replay: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6a3.8 3.8 0 1 0 1.1-2.7M2.2 1.6v2.2h2.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
