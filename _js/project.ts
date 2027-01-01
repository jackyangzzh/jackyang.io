import { announce } from "./copy.ts";
import { $, $$, afterPaint, markCurrent, plain, root, spy } from "./dom.ts";
import { players } from "./player.ts";

function contents() {
  const box = $(HTMLElement, "[data-toc]");
  const list = $(HTMLElement, "[data-toc-list]", box);
  const toggle = $(HTMLButtonElement, ".toc__toggle", box);
  const title = $(HTMLElement, ".toc__current", toggle);
  const headings = $$(HTMLElement, "[data-prose] > h2[id]");
  const isOpen = () => toggle.ariaExpanded === "true";
  const close = () => { toggle.ariaExpanded = "false"; };

  const links = headings.map((heading) => {
    const link = document.createElement("a");
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent;
    link.addEventListener("click", (e) => {
      if (!isOpen() || !plain(e)) return;
      close();
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
    const item = document.createElement("li");
    item.append(link);
    list.append(item);
    return link;
  });

  toggle.addEventListener("click", () => {
    toggle.ariaExpanded = String(!isOpen());
    if (isOpen() && list.getBoundingClientRect().bottom > innerHeight) box.scrollIntoView({ behavior: "instant" });
  });
  box.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !isOpen()) return;
    close();
    toggle.focus({ preventScroll: true });
  });
  for (const event of ["click", "focusin"]) {
    document.addEventListener(event, (e) => { if (e.target instanceof Node && !box.contains(e.target)) close(); });
  }

  // On a short screen, a heading can land below the usual reading line.
  const margin = getComputedStyle($(HTMLElement, "[data-prose] > h2[id]"));
  const landing = () => Number.parseFloat(getComputedStyle(root).scrollPaddingTop) + Number.parseFloat(margin.scrollMarginTop);
  spy(headings, () => Math.max(innerHeight * 0.32, Math.ceil(landing()) + 1), (index) => {
    markCurrent(links, (_, i) => i === index);
    title.textContent = links[index]?.textContent ?? "On this page";
  });
}

// The poster is a plain link to YouTube; a click swaps in the private player.
function videos() {
  let restore: (() => void) | undefined;
  for (const poster of $$(HTMLAnchorElement, "[data-video-id]")) {
    poster.addEventListener("click", (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      if (!navigator.onLine) {
        const meta = $(HTMLElement, ".video__meta", poster);
        poster.dataset.offlineOriginal ??= meta.innerHTML;
        meta.textContent = "Offline — reconnect to play";
        announce("Offline. Reconnect to play this video.");
        addEventListener("online", () => {
          if (poster.dataset.offlineOriginal) {
            meta.innerHTML = poster.dataset.offlineOriginal;
            delete poster.dataset.offlineOriginal;
          }
        }, { once: true });
        return;
      }
      restore?.();
      const frame = document.createElement("div");
      const player = document.createElement("iframe");
      frame.className = "video__frame";
      frame.style.backgroundImage = `url("${$(HTMLImageElement, "img", poster).currentSrc}")`;
      player.src = `https://www.youtube-nocookie.com/embed/${poster.dataset.videoId}?autoplay=1&rel=0&playsinline=1`;
      player.title = poster.dataset.videoTitle ?? "";
      player.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen";
      player.referrerPolicy = "strict-origin-when-cross-origin";
      player.addEventListener("load", () => frame.classList.add("is-ready"), { once: true });
      frame.append(player);
      poster.replaceWith(frame);
      restore = () => frame.replaceWith(poster);
      player.focus();
    });
  }
}

players();
videos();
afterPaint(contents);
