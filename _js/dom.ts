export const root = document.documentElement;
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");

type Kind<T> = new () => T;

export const $$ = <T extends Element>(kind: Kind<T>, selector: string, scope: ParentNode = document): T[] =>
  [...scope.querySelectorAll(selector)].filter((el): el is T => el instanceof kind);

// The markup is ours, so a missing element is a bug, not a case to handle.
export function $<T extends Element>(kind: Kind<T>, selector: string, scope?: ParentNode): T {
  const [el] = $$(kind, selector, scope);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
}

// A left click with no modifier asking for a new tab or window.
export const plain = (e: MouseEvent) => !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

// Reading geometry before the first frame would force an early layout.
export const afterPaint = (callback: () => void) => requestAnimationFrame(() => setTimeout(callback, 0));

export function markCurrent<T extends Element>(links: T[], current: (link: T, index: number) => boolean, value = "location") {
  for (const [i, link] of links.entries()) {
    if (current(link, i)) link.setAttribute("aria-current", value);
    else link.removeAttribute("aria-current");
  }
}

// Reports the last target above a reading line, whenever it changes.
export function spy(targets: Element[], line: () => number, change: (index: number) => void) {
  let last: number | undefined;
  const update = () => {
    const index = targets.findLastIndex((el) => el.getBoundingClientRect().top <= line());
    if (index !== last) change((last = index));
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}
