// Progressive enhancement: every page works without these scripts.
import { commands } from "./commands.ts";
import { copyButtons } from "./copy.ts";
import { $, $$, plain, reduced } from "./dom.ts";
import { theme } from "./theme.ts";

function header() {
  const bar = $(HTMLElement, ".hd");
  const update = () => bar.classList.toggle("is-scrolled", scrollY > 4);
  addEventListener("scroll", update, { passive: true });
  update();
}

// The checkbox opens the menu without a script; this makes the rest inert.
function menu() {
  const toggle = $(HTMLInputElement, "[data-menu-toggle]");
  const panel = $(HTMLElement, "[data-menu]");
  const page = $$(HTMLElement, "main, footer, .skip");
  const set = (open: boolean) => {
    toggle.checked = open;
    toggle.ariaExpanded = String(open);
    for (const el of page) el.inert = open;
    if (!open && document.activeElement?.closest("[data-menu], [data-menu-toggle]")) (toggle.checkVisibility() ? toggle : $(HTMLElement, ".hd__mark")).focus();
    panel.inert = !open;
  };
  const close = () => set(false);
  toggle.addEventListener("change", () => set(toggle.checked));
  panel.addEventListener("click", (e) => { if (e.target instanceof Element && e.target.closest("a")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  matchMedia("(min-width: 56em)").addEventListener("change", close);
  set(toggle.checked);
  return close;
}

const onScreen = (el: Element) => {
  const { width, top, bottom } = el.getBoundingClientRect();
  return width > 0 && bottom > 0 && top < innerHeight;
};

// The image you click travels into the case-study hero, and back. One element
// per page may carry the name, so it moves to the image of the linked project.
function shareImage(transition: ViewTransition | null, url: string | null | undefined) {
  if (!transition || !url || reduced.matches) return;
  const { pathname } = new URL(url);
  const link = $$(HTMLAnchorElement, "[data-vt-link]").find((a) => a.pathname === pathname);
  if (!link) return;
  const image = [...$$(HTMLImageElement, `[data-slide="${link.dataset.preview}"] img`), ...$$(HTMLImageElement, "img", link)].find(onScreen);
  if (!image) return;

  const heroes = $$(HTMLElement, ".cs__img");
  for (const hero of heroes) hero.style.viewTransitionName = "";
  image.style.viewTransitionName = "hero-media";
  transition.ready.catch(() => { /* Skipped. */ });
  const done = () => {
    image.style.viewTransitionName = "";
    for (const hero of heroes) hero.style.viewTransitionName = "hero-media";
  };
  void transition.finished.then(done, done);
}

const skipAssetTransition = (url: string | null | undefined) => {
  if (!url) return false;
  const { pathname } = new URL(url);
  return /^\/assets\//.test(pathname) || /\.(?:pdf|svg|xml|txt|json)$/i.test(pathname);
};

function projectLinks() {
  if (!("navigation" in window)) return;
  document.addEventListener("click", (e) => {
    const link = e.target instanceof Element && e.target.closest<HTMLAnchorElement>("a[data-vt-link]");
    if (link && plain(e)) navigation.updateCurrentEntry({ state: `${link.href} ${innerWidth} ${scrollY}` });
  });
  addEventListener("pageswap", (e) => {
    if (skipAssetTransition(e.activation?.entry.url)) return e.viewTransition?.skipTransition();
    shareImage(e.viewTransition, e.activation?.entry.url);
  });
  addEventListener("pagereveal", (e) => {
    const from = navigation.activation?.from?.url;
    const place = String(navigation.currentEntry?.getState());
    // Restore before the snapshot: fonts and media settling above the card
    // can shift native scroll restoration on a cold Back.
    if (navigation.activation?.navigationType === "traverse" && place.startsWith(`${from} ${innerWidth} `)) {
      scrollTo({ top: Number(place.split(" ").at(-1)), behavior: "instant" });
    }
    shareImage(e.viewTransition, from);
  });
}

theme();
projectLinks();
copyButtons();
commands(menu());
header();
