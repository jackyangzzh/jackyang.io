import { $, reduced } from "./dom.js";

export function bindAnimation() {
  const loop = $(".animation");
  if (!loop) return;
  const video = $("video", loop);
  const button = $("button", loop);
  bindLoop(video, button, () => {
    button.classList.toggle("is-paused", video.paused);
    button.innerHTML = video.paused ? playbackIcons.play : playbackIcons.pause;
    button.setAttribute("aria-label", video.paused ? "Play animation" : "Pause animation");
  });
  button.hidden = false;
}

// The waveform and videos share the same limits on automatic playback.
export function observePlayback(element, update, threshold = 0) {
  let inView = false;
  const check = () => update(inView && !document.hidden && !reduced.matches);
  new IntersectionObserver(entries => {
    const entry = entries.at(-1);
    inView = entry.isIntersecting && entry.intersectionRatio >= threshold;
    // An entry can arrive after a manual Play. Reduced motion only blocks autoplay here.
    if (inView && reduced.matches && !document.hidden) return;
    check();
  }, { threshold }).observe(element);
  document.addEventListener("visibilitychange", check);
  reduced.addEventListener("change", check);
}

// A visitor's pause survives scrolling, tab switches and motion changes.
export function bindLoop(video, button, render) {
  video.controls = false;
  let held = false;
  let failed = false;
  function sync() {
    render();
    button.classList.toggle("is-failed", failed);
    if (failed) {
      button.textContent = "Retry";
      button.setAttribute("aria-label", "Retry video");
    }
  }
  function fail() {
    if (failed) return;
    failed = held = true;
    video.pause();
    // A decoder error can leave a frozen frame. Reload only on explicit retry.
    video.parentElement.style.backgroundImage = 'url("' + video.poster + '")';
    video.style.opacity = "0";
    sync();
  }
  function play() {
    // The desktop MP4s average 2.5 Mbps. Calling load() earlier bypasses preload="none".
    const compact = $("source[media]", video);
    const connection = navigator.connection;
    if (!video.readyState && compact && !matchMedia(compact.media).matches &&
        (connection?.saveData || connection?.downlink < 2.5)) {
      compact.removeAttribute("media");
      video.load();
    } else if (failed) video.load();
    if (failed) {
      video.style.opacity = "";
      video.parentElement.style.backgroundImage = "";
    }
    held = failed = false;
    video.play().catch(error => {
      if (error.name === "NotSupportedError") fail();
      else sync();
    });
  }
  function toggle() {
    if (video.paused) return play();
    held = true;
    video.pause();
  }
  observePlayback(video, allowed => {
    if (!allowed && !video.paused) video.pause();
    if (allowed && !held && video.paused) play();
  });
  // A failed <source> can leave play() pending. Let the browser try each fallback.
  video.addEventListener("error", event => {
    if (event.target === video || event.target === video.lastElementChild) fail();
  }, true);
  video.addEventListener("click", toggle);
  button.addEventListener("click", toggle);
  video.addEventListener("play", sync);
  video.addEventListener("pause", sync);
  sync();
}

export const playbackIcons = {
  pause: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2v8M8.5 2v8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  play: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.2v7.6L9.8 6z" fill="currentColor"/></svg>',
  replay: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6a3.8 3.8 0 1 0 1.1-2.7M2.2 1.6v2.2h2.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
