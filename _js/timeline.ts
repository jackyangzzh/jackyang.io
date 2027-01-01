import { $, $$ } from "./dom.ts";

// The build places "now". Move it to today, so the chart stays right between
// rebuilds; the ongoing bars and the start of "expected" follow it.
function moveToToday(chart: HTMLElement) {
  const built = Number(chart.style.getPropertyValue("--now"));
  const today = ((Date.now() / 1000 - Number(chart.dataset.t0)) / Number(chart.dataset.span)) * 100;
  chart.style.setProperty("--now", String(Math.min(100, Math.max(built, today))));
  $(HTMLElement, "[data-tl-month]", chart).textContent = new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function timeline() {
  const chart = $(HTMLElement, "[data-tl]");
  const tip = $(HTMLElement, "[data-tl-tip]", chart);
  const scroller = $(HTMLElement, "[data-tl-scroll]", chart);
  const bars = $$(HTMLAnchorElement, ".tl__bar", chart);
  moveToToday(chart);

  // On narrow screens the chart scrolls; start at "now". Keep that edge on
  // rotation unless the reader scrolled back in time.
  let end = 0;
  new ResizeObserver(() => {
    const atEnd = scroller.scrollLeft >= end - 1;
    end = scroller.scrollWidth - scroller.clientWidth;
    if (atEnd) scroller.scrollLeft = end;
  }).observe(scroller);

  const showTip = (bar: HTMLElement) => {
    for (const [i, line] of [...tip.children].entries()) line.textContent = [bar.dataset.tipTitle, bar.dataset.tipSub, bar.dataset.tipDates][i] ?? "";
    tip.hidden = false;
    const outer = chart.getBoundingClientRect();
    const box = bar.getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    tip.style.left = `${Math.max(half, Math.min(outer.width - half, box.left + box.width / 2 - outer.left))}px`;
    tip.style.top = `${box.top - outer.top}px`;
  };

  // A bar and its entry below light each other up.
  for (const bar of bars) {
    const entry = $(HTMLElement, bar.hash);
    const respond = (on: boolean) => {
      if (on) showTip(bar);
      else tip.hidden = true;
      entry.classList.toggle("is-lit", on);
    };
    for (const event of ["pointerenter", "focus"]) bar.addEventListener(event, () => respond(true));
    for (const event of ["pointerleave", "blur"]) bar.addEventListener(event, () => respond(false));
    bar.addEventListener("click", () => {
      tip.hidden = true;
      entry.classList.add("is-lit");
      setTimeout(() => entry.classList.remove("is-lit"), 1800);
    });
    entry.addEventListener("pointerenter", () => bar.classList.add("is-active"));
    entry.addEventListener("pointerleave", () => bar.classList.remove("is-active"));
  }
}
