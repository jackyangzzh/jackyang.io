import { $, $$, esc } from "./dom.js";

export function timeline() {
  const tl = $("[data-tl]");
  if (!tl) return;
  const tip = $("[data-tl-tip]", tl);
  const scroller = $("[data-tl-scroll]", tl);
  const bars = $$(".tl__bar", tl);

  // The build places "now"; move it to today so it stays right between
  // rebuilds, along with the ongoing bars and the start of "expected".
  const t0 = +tl.dataset.t0;
  const span = +tl.dataset.span;
  const nowEl = $(".tl__now", tl);
  const pct = (el, prop) => parseFloat(el.style.getPropertyValue(prop));
  const now = ((Date.now() / 1000 - t0) / span) * 100;
  if (nowEl && span && now > pct(tl, "--now") && now <= 100) {
    tl.style.setProperty("--now", `${now.toFixed(3)}%`);
    const month = $("[data-tl-month]", nowEl);
    if (month) month.textContent = new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
    bars.forEach((b) => {
      const l = pct(b, "--l");
      if (b.classList.contains("is-now")) b.style.setProperty("--w", `${(now - l).toFixed(3)}%`);
      const future = $(".tl__future", b);
      if (future) future.style.setProperty("--f", Math.min(100, ((now - l) / pct(b, "--w")) * 100).toFixed(2));
    });
  }

  // On narrow screens the chart scrolls; start at "now".
  // Keep that edge on rotation unless the reader scrolled back in time.
  let end = 0;
  new ResizeObserver(() => {
    const atEnd = scroller.scrollLeft >= end - 1;
    end = scroller.scrollWidth - scroller.clientWidth;
    if (atEnd) scroller.scrollLeft = end;
  }).observe(scroller);

  const light = (id, on) => { const en = id && document.getElementById(id); if (en) en.classList.toggle("is-lit", on); };
  const showTip = (b) => {
    tip.innerHTML = `<b>${esc(b.dataset.tipTitle)}</b><span>${esc(b.dataset.tipSub)}</span><span>${esc(b.dataset.tipDates)}</span>`;
    tip.hidden = false;
    const tr = tl.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    const w = tip.offsetWidth;
    const x = Math.max(w / 2, Math.min(tr.width - w / 2, br.left + br.width / 2 - tr.left));
    tip.style.left = `${x}px`;
    tip.style.top = `${br.top - tr.top}px`;
    requestAnimationFrame(() => tip.classList.add("is-open"));
  };
  const hideTip = () => { tip.classList.remove("is-open"); tip.hidden = true; };

  bars.forEach((b) => {
    b.addEventListener("pointerenter", () => { showTip(b); light(b.dataset.target, true); });
    b.addEventListener("pointerleave", () => { hideTip(); light(b.dataset.target, false); });
    b.addEventListener("focus", () => showTip(b));
    b.addEventListener("blur", hideTip);
    b.addEventListener("click", () => {
      hideTip();
      const id = b.dataset.target;
      light(id, true);
      setTimeout(() => light(id, false), 1800);
    });
  });

  // Hovering an entry lights its bar.
  $$("[data-entry]").forEach((en) => {
    const bar = bars.find((b) => b.dataset.target === en.id);
    if (!bar) return;
    en.addEventListener("pointerenter", () => bar.classList.add("is-active"));
    en.addEventListener("pointerleave", () => bar.classList.remove("is-active"));
  });
}
