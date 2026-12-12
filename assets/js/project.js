import { $, $$, esc, plain, afterPaint } from "./lib/dom.js";
import { bindAnimation, bindLoop } from "./lib/playback.js";

function toc() {
  const box = $("[data-toc]");
  const prose = $("[data-prose]");
  if (!box || !prose) return;
  const headings = $$(":scope > h2[id]", prose);
  if (headings.length < 2) return;
  const list = $("[data-toc-list]", box);
  list.innerHTML = headings.map((h) => `<li><a href="#${esc(h.id)}">${esc(h.textContent)}</a></li>`).join("");
  const line = document.createElement("span");
  line.className = "toc__line";
  line.setAttribute("aria-hidden", "true");
  list.append(line);
  box.hidden = false;
  const links = $$("a", list);
  const toggle = $(".toc__toggle", box);
  const count = $(".toc__count", toggle);
  const title = $(".toc__current", toggle);
  const expanded = () => toggle.getAttribute("aria-expanded") === "true";
  const close = () => toggle.setAttribute("aria-expanded", "false");
  toggle.addEventListener("click", () => {
    if (expanded()) return close();
    toggle.setAttribute("aria-expanded", "true");
    if (list.getBoundingClientRect().bottom > innerHeight) {
      box.scrollIntoView({ block: "start", behavior: "instant" });
    }
  });
  box.addEventListener("keydown", event => {
    if (event.key === "Escape" && expanded()) {
      close();
      toggle.focus({ preventScroll: true });
    }
  });
  box.addEventListener("focusout", event => {
    if (expanded() && !box.contains(event.relatedTarget)) close();
  });
  document.addEventListener("click", event => {
    if (expanded() && !box.contains(event.target)) close();
  });
  links.forEach((link, index) => {
    link.addEventListener("click", event => {
      if (!expanded() || !plain(event)) return;
      close();
      const heading = headings[index];
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
  });

  let last;
  const setActive = (i) => {
    if (i === last) return;
    last = i;
    links.forEach((a, j) => {
      a.classList.toggle("is-active", i === j);
      if (i === j) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
    const a = links[i];
    count.textContent = a ? `${i + 1} / ${links.length}` : "";
    title.textContent = a ? a.textContent : "On this page";
    if (a) {
      line.style.transform = `translateY(${a.offsetTop}px) scaleY(${a.offsetHeight})`;
      line.classList.add("is-on");
    } else line.classList.remove("is-on");
  };
  // On a short screen, a fragment can land below the usual reading line.
  let anchorTop;
  function measure() {
    anchorTop = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
      + parseFloat(getComputedStyle(headings[0]).scrollMarginTop);
    last = undefined;
    onScroll();
  }
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = Math.max(innerHeight * 0.32, Math.ceil(anchorTop) + 1);
      let idx = -1;
      headings.forEach((h, i) => { if (h.getBoundingClientRect().top < y) idx = i; });
      setActive(idx);
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", measure);
  new ResizeObserver(measure).observe(list);
  measure();
}

function videos() {
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-video-id]");
    if (!a || !plain(e)) return;
    e.preventDefault();
    const frame = document.createElement("div");
    frame.className = "video__frame";
    const start = a.dataset.videoStart ? `&start=${encodeURIComponent(a.dataset.videoStart)}` : "";
    frame.innerHTML =
      `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(a.dataset.videoId)}?autoplay=1&rel=0&playsinline=1${start}" ` +
      `title="${esc(a.dataset.videoTitle)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ` +
      `allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    const poster = $("img", a);
    if (poster) frame.style.backgroundImage = `url("${poster.currentSrc}")`;
    a.replaceWith(frame);
    const player = $("iframe", frame);
    player.addEventListener("load", () => frame.classList.add("is-ready"), { once: true });
    player.focus();
  });

  // Short demo clips play while on screen (muted loops), never with reduced motion.
  // With this script, a quiet Play/Pause replaces the native control bar; a
  // clip the visitor paused stays paused when it scrolls back into view.
  $$("video[data-deferred-video]").forEach((v) => {
    const box = document.createElement("div");
    const btn = document.createElement("button");
    box.className = "loop";
    btn.type = "button";
    btn.className = "loop__btn mono";
    const sync = () => {
      const on = !v.paused;
      btn.textContent = on ? "Pause" : "Play";
      btn.setAttribute("aria-label", on ? "Pause clip" : "Play clip");
      box.classList.toggle("is-paused", !on);
    };
    v.removeAttribute("controls");
    v.before(box);
    box.append(v, btn);
    bindLoop(v, btn, sync);
  });
}

bindAnimation();
videos();
afterPaint(toc);
