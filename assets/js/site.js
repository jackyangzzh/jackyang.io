// jackyang.io — progressive enhancement. Every page works without this file.
import { $, $$, root, reduced, plain, afterPaint } from "./lib/dom.js";
import { cmdk } from "./lib/commands.js";

// A polite live region for small confirmations ("Copied"). An open modal
// dialog makes the rest of the page inert, so it must speak through its own.
const live = document.createElement("div");
live.className = "sr-only";
live.setAttribute("aria-live", "polite");
document.body.append(live);
let saying;
const announce = (msg) => {
  const region = $("dialog[open] [aria-live]") || live;
  region.textContent = "";
  clearTimeout(saying);
  saying = setTimeout(() => { region.textContent = msg; }, 60);
};

const osDark = matchMedia("(prefers-color-scheme: dark)");
const currentTheme = () => root.getAttribute("data-theme") || (osDark.matches ? "dark" : "light");
const themeMetas = $$('meta[name="theme-color"]');
const themeColors = Object.fromEntries(themeMetas.map((m) => [m.dataset.scheme, m.content]));

function syncThemeUI() {
  const t = currentTheme();
  $$("[data-theme-toggle]").forEach((b) => b.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme"));
  // Each tag answers for its own colour scheme; a chosen theme overrides both.
  const chosen = root.getAttribute("data-theme");
  themeMetas.forEach((m) => { m.content = themeColors[chosen || m.dataset.scheme]; });
}

function applyTheme(next) {
  root.setAttribute("data-theme", next);
  try { localStorage.setItem("theme", next); } catch { /* private mode */ }
  syncThemeUI();
}

// A press on the toggle opens the new theme from it. From the keyboard or
// the command menu there is no origin, and the theme switches at once.
function toggleTheme(origin) {
  const next = currentTheme() === "dark" ? "light" : "dark";
  if (!origin || !document.startViewTransition || reduced.matches) return applyTheme(next);
  const r = origin.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty("--vt-x", `${x}px`);
  root.style.setProperty("--vt-y", `${y}px`);
  root.style.setProperty("--vt-r", `${rad}px`);
  root.classList.add("theme-vt");
  const t = document.startViewTransition(() => applyTheme(next));
  t.finished.finally(() => root.classList.remove("theme-vt"));
}

function theme() {
  syncThemeUI();
  osDark.addEventListener("change", syncThemeUI);
  $$("[data-theme-toggle]").forEach((b) => b.addEventListener("click", (e) => toggleTheme(e.detail ? b : null)));
}

function header() {
  const hd = $("[data-hd]");
  if (!hd) return;
  const on = () => hd.classList.toggle("is-scrolled", scrollY > 4);
  on();
  addEventListener("scroll", on, { passive: true });
}

function menu() {
  const btn = $("[data-menu-toggle]");
  const panel = $("[data-menu]");
  if (!btn || !panel) return;
  const background = $$("main, footer, .skip");
  let previousInert = [];
  btn.checked = false;
  panel.inert = true;
  const isOpen = () => btn.getAttribute("aria-expanded") === "true";
  const set = (open) => {
    if (open === isOpen()) return;
    btn.checked = open;
    btn.setAttribute("aria-expanded", String(open));
    root.classList.toggle("menu-open", open);
    if (open) {
      previousInert = background.map((element) => element.inert);
      background.forEach((element) => { element.inert = true; });
      panel.inert = false;
      panel.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => { if (isOpen()) panel.classList.add("is-open"); }));
    } else {
      background.forEach((element, index) => { element.inert = previousInert[index]; });
      if (panel.contains(document.activeElement) || document.activeElement === btn) {
        (btn.getClientRects().length ? btn : $(".hd__mark")).focus();
      }
      panel.inert = true;
      panel.classList.remove("is-open");
      setTimeout(() => { if (!isOpen()) panel.hidden = true; }, 200);
    }
  };
  btn.addEventListener("change", () => set(btn.checked));
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", (e) => {
    if (!isOpen() || $("dialog[open]")) return;
    if (e.key === "Escape") { set(false); btn.focus(); }
    else if (e.key === "Tab") {
      const controls = $$("[data-hd] a[href], [data-hd] button, [data-menu-toggle], [data-menu] a[href]")
        .filter((element) => !element.disabled && element.tabIndex >= 0 && element.getClientRects().length && !element.closest("[inert]"));
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (e.shiftKey && (document.activeElement === first || !controls.includes(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !controls.includes(document.activeElement))) {
        e.preventDefault(); first.focus();
      }
    }
  });
  matchMedia("(min-width: 56em)").addEventListener("change", (e) => { if (e.matches && isOpen()) set(false); });
  return () => set(false);
}

// One 2px line under the current option that glides to whatever is hovered
// or focused: the leading edge moves first, the trailing edge 140ms later.
function tracks() {
  $$("[data-track]").forEach((track) => {
    const line = document.createElement("span");
    line.className = "track__line";
    line.setAttribute("aria-hidden", "true");
    track.append(line);
    track.classList.add("has-line");

    const options = $$(":scope > li > a, :scope > li > button", track);
    const current = () => options.find(a => a.matches('[aria-current], [aria-pressed="true"]'));
    let shown = null;
    let pointerIn = false;

    const place = (el, instant) => {
      if (!el || !el.offsetWidth) { line.classList.remove("is-on"); shown = null; return; }
      const tr = track.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const prev = shown && shown.isConnected ? shown.getBoundingClientRect() : null;
      const dir = prev ? Math.sign(r.left - prev.left) : 0;
      line.style.setProperty("--lag-l", dir > 0 ? ".14s" : "0s");
      line.style.setProperty("--lag-r", dir < 0 ? ".14s" : "0s");
      const jump = instant || !shown;
      if (jump) line.classList.add("is-instant");
      line.style.left = `${r.left - tr.left}px`;
      line.style.right = `${tr.right - r.right}px`;
      if (jump) { void line.offsetWidth; line.classList.remove("is-instant"); }
      line.classList.add("is-on");
      shown = el;
    };
    const rest = () => place(current());

    track.addEventListener("pointerover", (e) => {
      pointerIn = true;
      const a = e.target.closest("a, button");
      if (a && track.contains(a)) place(a);
    });
    track.addEventListener("pointerleave", () => { pointerIn = false; rest(); });
    // Keyboard focus places the line at once; only the pointer makes it glide.
    track.addEventListener("focusin", (e) => place(e.target.closest("a, button"), e.target.matches(":focus-visible")));
    track.addEventListener("focusout", () => setTimeout(() => { if (!track.contains(document.activeElement)) rest(); }, 0));
    track.addEventListener("track:update", () => { if (!pointerIn && !track.querySelector(":focus-visible")) rest(); });
    new ResizeObserver(() => place(current(), true)).observe(track);
    document.fonts.ready.then(() => place(current(), true));
  });
}

// The image you click travels into the case-study hero. Only one element
// per page may carry the name, so it moves to the clicked card's image.
function vtLinks() {
  if (!window.navigation) return;
  document.addEventListener("click", e => {
    const link = e.target.closest("[data-vt-link]");
    if (!link || !plain(e)) return;
    const project = { url: link.href, y: scrollY, width: innerWidth };
    navigation.updateCurrentEntry({ state: { project } });
  });
  const match = (transition, url) => {
    if (!transition || !url || reduced.matches) return;
    const path = new URL(url).pathname;
    const link = $$("[data-vt-link]").find(a => a.pathname === path);
    if (!link) return;
    const img = link.hasAttribute("data-preview") && matchMedia("(min-width: 64em)").matches
      ? $(`[data-slide="${link.dataset.preview}"] img`) : $("img", link);
    if (!img) return;
    const rect = img.getBoundingClientRect();
    if (!rect.width || rect.bottom <= 0 || rect.top >= innerHeight) return;
    const hero = $(".cs__img");
    if (hero) hero.style.viewTransitionName = "";
    img.style.viewTransitionName = "hero-media";
    transition.finished.then(() => {
      img.style.viewTransitionName = "";
      if (hero) hero.style.viewTransitionName = "hero-media";
    });
  };
  addEventListener("pageswap", e => match(e.viewTransition, e.activation?.entry.url));
  addEventListener("pagereveal", e => {
    const activation = navigation.activation;
    const from = activation?.from?.url;
    const saved = navigation.currentEntry.getState()?.project;
    // Restore before the return snapshot. Native scroll anchoring can shift
    // the card while the fonts and media above it settle on a cold Back.
    if (activation?.navigationType === "traverse" && saved && saved.url === from && saved.width === innerWidth) {
      scrollTo({ top: saved.y, behavior: "instant" });
    }
    match(e.viewTransition, from);
  });
}

// Plays once, when the footer comes into view.
function turn() {
  const el = $("[data-turn]");
  if (!el || reduced.matches) return;
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((en) => en.isIntersecting)) return;
    el.classList.add("is-on");
    io.disconnect();
  }, { threshold: 1 });
  io.observe(el);
}

async function copyText(value, msg) {
  try { await navigator.clipboard.writeText(value); announce(msg); return true; }
  catch { return false; }
}

function copy() {
  if (!navigator.clipboard) return;
  $$("[data-copy-fallback]").forEach((el) => { el.hidden = true; });
  $$("[data-copy]").forEach((b) => {
    b.hidden = false;
    let timer = 0;
    b.addEventListener("click", async () => {
      // A refused clipboard still gets the visitor to the address.
      if (!(await copyText(b.dataset.copy, "Email address copied"))) { location.href = `mailto:${b.dataset.copy}`; return; }
      b.classList.add("is-done");
      clearTimeout(timer);
      timer = setTimeout(() => b.classList.remove("is-done"), 1600);
    });
  });
}

// These only wire up listeners, so they run right away.
theme();
const closeMenu = menu();
vtLinks();
copy();
cmdk({ currentTheme, toggleTheme, copyText, announce, closeMenu });

afterPaint(() => {
  header();
  tracks();
  turn();
});
