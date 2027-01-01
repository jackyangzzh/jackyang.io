import { $, $$, reduced, root } from "./dom.ts";

const button = $(HTMLButtonElement, ".hd__theme");
const command = $(HTMLButtonElement, "[data-theme-command]");
const osDark = matchMedia("(prefers-color-scheme: dark)");
const current = () => root.dataset.theme ?? (osDark.matches ? "dark" : "light");
let chosen = current();
let latest: ViewTransition | undefined;

const other = (theme: string) => (theme === "dark" ? "light" : "dark");

function sync() {
  button.ariaLabel = `Switch to ${other(current())} theme`;
  $(HTMLElement, "span", command).textContent = button.ariaLabel;
  for (const meta of $$(HTMLMetaElement, "meta[data-scheme]")) meta.media = meta.dataset.scheme === current() ? "all" : "not all";
}

function apply() {
  root.dataset.theme = chosen;
  try {
    localStorage.setItem("theme", chosen);
  } catch { /* Storage is blocked: the choice lasts for this page. */ }
  sync();
}

// A press on the button opens the new theme from it, as a circle. From the
// keyboard or the command menu there is no origin, and the theme just switches.
function toggle(pressed: boolean) {
  chosen = other(chosen);
  if (!pressed || reduced.matches || !("startViewTransition" in document)) return apply();

  const { left, top, width, height } = button.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  root.style.setProperty("--vt-origin", `${x}px ${y}px`);
  root.style.setProperty("--vt-radius", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  root.classList.add("theme-vt");
  const transition = (latest = document.startViewTransition(apply));
  transition.ready.catch(() => { /* Skipped by a second press. */ });
  const done = () => {
    if (latest === transition) root.classList.remove("theme-vt");
  };
  void transition.finished.then(done, done);
}

export function theme() {
  sync();
  osDark.addEventListener("change", () => {
    chosen = current();
    sync();
  });
  button.addEventListener("click", (e) => toggle(e.detail > 0));
  command.addEventListener("click", () => toggle(false));
  button.hidden = false;
}
