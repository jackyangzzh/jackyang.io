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
  if (nowEl && span && now > pct(nowEl, "--l") && now <= 100) {
    nowEl.style.setProperty("--l", `${now.toFixed(3)}%`);
    const month = $("[data-tl-month]", nowEl);
    if (month) month.textContent = new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
    bars.forEach((b) => {
      const l = pct(b, "--l");
      if (b.classList.contains("is-now")) b.style.setProperty("--w", `${(now - l).toFixed(3)}%`);
      const future = $(".tl__future", b);
      if (future) future.style.setProperty("--f", Math.min(100, ((now - l) / pct(b, "--w")) * 100).toFixed(2));
    });
  }

  // A name too long for its bar widens the bar just enough to hold it, when
  // the row has free space before the next bar; otherwise the name hides.
  // The template emits each track in date order. Group once so a bar's
  // next neighbour is known without scanning the whole chart on resize.
  const rows = [];
  for (const track of $$(".tl__track", tl)) {
    const lanes = new Map();
    for (const bar of $$(".tl__bar", track)) {
      const row = bar.style.getPropertyValue("--row");
      if (!lanes.has(row)) lanes.set(row, []);
      lanes.get(row).push(bar);
    }
    rows.push(...lanes.values());
  }

  function fit() {
    bars.forEach(bar => { bar.style.width = ""; });
    const sizes = [];
    for (const row of rows) {
      row.forEach((bar, i) => {
        const need = $(".tl__label", bar).offsetWidth + 16;
        const next = row[i + 1]?.offsetLeft ?? bar.parentElement.clientWidth;
        const short = need > bar.clientWidth;
        const tight = short && bar.offsetLeft + need + 4 > next;
        sizes.push({ bar, tight, width: short && !tight ? `${need}px` : "" });
      });
    }
    for (const { bar, tight, width } of sizes) {
      bar.style.width = width;
      bar.classList.toggle("is-tight", tight);
    }
  }
  new ResizeObserver(fit).observe(tl);
  if (document.fonts.status === "loading") document.fonts.ready.then(fit);

  // On narrow screens the chart scrolls; start at "now".
  requestAnimationFrame(() => { if (scroller.scrollWidth > scroller.clientWidth + 4) scroller.scrollLeft = scroller.scrollWidth; });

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
