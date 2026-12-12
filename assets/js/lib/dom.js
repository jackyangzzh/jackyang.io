export const root = document.documentElement;
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// A plain left click, with no modifier asking for a new tab or window.
export const plain = (e) => !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

// Reading geometry before the first frame forces an initial layout inside
// the script. Wait for the browser to paint first.
export function afterPaint(callback) {
  requestAnimationFrame(() => setTimeout(callback, 0));
}
