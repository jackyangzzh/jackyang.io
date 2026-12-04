// jackyang.io — progressive enhancement. Every page works without this file;
// it adds motion, the interactive figures and a few conveniences.
(() => {
  "use strict";

  const d = document;
  const root = d.documentElement;
  const $ = (s, el = d) => el.querySelector(s);
  const $$ = (s, el = d) => Array.from(el.querySelectorAll(s));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  // A plain left click, with no modifier asking for a new tab or window.
  const plain = (e) => !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

  // A polite live region for small confirmations ("Copied").
  const live = d.createElement("div");
  live.className = "sr-only";
  live.setAttribute("aria-live", "polite");
  d.body.append(live);
  const announce = (msg) => { live.textContent = ""; setTimeout(() => { live.textContent = msg; }, 60); };

  /* ------------------------------------------------------------ theme */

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
    if (!origin || !d.startViewTransition || reduced.matches) return applyTheme(next);
    const r = origin.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${rad}px`);
    root.classList.add("theme-vt");
    const t = d.startViewTransition(() => applyTheme(next));
    t.finished.finally(() => root.classList.remove("theme-vt"));
  }

  function theme() {
    syncThemeUI();
    osDark.addEventListener("change", syncThemeUI);
    $$("[data-theme-toggle]").forEach((b) => b.addEventListener("click", (e) => toggleTheme(e.detail ? b : null)));
  }

  /* ------------------------------------------------------------ header + menu */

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
    panel.inert = true;
    const isOpen = () => btn.getAttribute("aria-expanded") === "true";
    const set = (open) => {
      if (open === isOpen()) return;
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
        if (panel.contains(d.activeElement) || d.activeElement === btn) {
          (btn.getClientRects().length ? btn : $(".hd__mark")).focus();
        }
        panel.inert = true;
        panel.classList.remove("is-open");
        setTimeout(() => { if (!isOpen()) panel.hidden = true; }, 200);
      }
    };
    btn.addEventListener("click", () => set(!isOpen()));
    panel.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    d.addEventListener("keydown", (e) => {
      if (!isOpen() || $("dialog[open]")) return;
      if (e.key === "Escape") { set(false); btn.focus(); }
      else if (e.key === "Tab") {
        const controls = $$("[data-hd] a[href], [data-hd] button, [data-menu] a[href]")
          .filter((element) => !element.disabled && element.tabIndex >= 0 && element.getClientRects().length && !element.closest("[inert]"));
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (e.shiftKey && (d.activeElement === first || !controls.includes(d.activeElement))) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && (d.activeElement === last || !controls.includes(d.activeElement))) {
          e.preventDefault(); first.focus();
        }
      }
    });
    matchMedia("(min-width: 56em)").addEventListener("change", (e) => { if (e.matches && isOpen()) set(false); });
  }

  /* ------------------------------------------------------------ travelling line */

  // One 2px line under the current option that glides to whatever is hovered
  // or focused: the leading edge moves first, the trailing edge 140ms later.
  function tracks() {
    $$("[data-track]").forEach((track) => {
      const line = d.createElement("span");
      line.className = "track__line";
      line.setAttribute("aria-hidden", "true");
      track.append(line);
      track.classList.add("has-line");

      const opts = () => $$(":scope > li > a, :scope > li > button", track);
      const current = () =>
        opts().find((a) => a.classList.contains("is-here")) ||
        opts().find((a) => a.matches('[aria-current="page"], [aria-pressed="true"]'));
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
        const low = Math.max(...opts().map((o) => o.getBoundingClientRect().bottom));
        line.style.setProperty("--row", `${Math.round(low - r.bottom)}px`);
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
      track.addEventListener("focusout", () => setTimeout(() => { if (!track.contains(d.activeElement)) rest(); }, 0));
      track.addEventListener("track:update", () => { if (!pointerIn && !track.contains(d.activeElement)) rest(); });
      new ResizeObserver(() => place(current(), true)).observe(track);
      d.fonts.ready.then(() => place(current(), true));
    });
  }

  /* ------------------------------------------------------------ section links */

  // A nav item like "/#experience" is "here" while its section is in view, so
  // on the home page the travelling line follows you from About to Experience.
  function sectionSpy() {
    const pairs = $$("[data-track] a[href*='#']")
      .map((a) => {
        const u = new URL(a.href, location.href);
        const sec = u.pathname === location.pathname && u.hash && d.getElementById(u.hash.slice(1));
        return sec ? [a, sec] : null;
      })
      .filter(Boolean);
    if (!pairs.length) return;
    const track = pairs[0][0].closest("[data-track]");
    const setHere = (link) => {
      pairs.forEach(([a]) => a.classList.toggle("is-here", a === link));
      track.dispatchEvent(new Event("track:update"));
    };
    // While a click's smooth scroll is in flight, the clicked item keeps the
    // line instead of the line tracking every section scrolled past.
    let locked = false;
    let lockTimer = 0;
    const unlock = () => { clearTimeout(lockTimer); locked = false; update(); };
    const lock = () => {
      locked = true;
      clearTimeout(lockTimer);
      lockTimer = setTimeout(unlock, 1500);
      addEventListener("scrollend", unlock, { once: true });
    };
    pairs.forEach(([a]) => a.addEventListener("click", (e) => { if (plain(e)) { setHere(a); lock(); } }));
    // Links to this very page (About, the wordmark) scroll back up and drop
    // the #hash rather than reloading the page.
    $$("a[href]").forEach((a) => {
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname !== location.pathname || u.hash || u.search) return;
      a.addEventListener("click", (e) => {
        if (!plain(e)) return;
        e.preventDefault();
        setHere(null);
        lock();
        history.replaceState(null, "", location.pathname);
        scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" });
      });
    });
    let ticking = false;
    const update = () => {
      ticking = false;
      if (locked) return;
      const y = innerHeight * 0.35;
      pairs.forEach(([a, sec]) => {
        const r = sec.getBoundingClientRect();
        const here = r.top <= y && r.bottom > y;
        if (here !== a.classList.contains("is-here")) {
          a.classList.toggle("is-here", here);
          a.closest("[data-track]").dispatchEvent(new Event("track:update"));
        }
      });
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ------------------------------------------------------------ Fig. 1: the conversation */

  // An illustrated conversation drawn as a voice waveform. On screen it plays
  // itself in real time: words arrive as they're "said", and each gap fills a
  // pause meter toward the agent's turn threshold. Hovering, dragging or the
  // keyboard takes over; the caption then shows who is speaking at the playhead.
  function signal() {
    const fig = $("[data-signal]");
    if (!fig) return;
    const stage = $("[data-signal-stage]", fig);
    const head = $("[data-signal-head]", fig);
    const time = $("[data-signal-time]", fig);
    const text = $("[data-signal-text]", fig);
    const btn = $("[data-signal-play]", fig);
    // Illustrative only: how long a gap must last before the agent may speak.
    const TURN = 0.4;
    let turns;
    try { turns = JSON.parse($("[data-signal-data]", fig).textContent); } catch { return; }
    if (!Array.isArray(turns) || !turns.length) return;

    // Six seconds in all. Pauses play in real time, so their
    // labels stay true; the speech is compressed to fit what's left.
    const LENGTH = 6;
    const raw = (x) => Number(x.pause != null ? x.pause : x.dur) || 1;
    const paused = turns.filter((x) => x.pause != null).reduce((a, x) => a + raw(x), 0);
    const spoken = turns.filter((x) => x.pause == null).reduce((a, x) => a + raw(x), 0);
    const squeeze = Math.min(1, Math.max(0.1, LENGTH - paused) / spoken);
    let t = 0;
    const segs = turns.map((x) => {
      const gap = x.pause != null;
      const dur = gap ? raw(x) : raw(x) * squeeze;
      const s = { who: x.who, text: x.text, gap, start: t, end: t + dur };
      t += dur;
      return s;
    });
    const total = t;
    const segAt = (tt) => segs.find((s) => tt >= s.start && tt < s.end) || segs[segs.length - 1];

    // Two copies of the wave, said and unsaid, each in a sliding mask.
    const wave = d.createElement("div");
    wave.className = "signal__wave";
    wave.setAttribute("aria-hidden", "true");
    wave.innerHTML = '<div class="signal__mask"><svg focusable="false"></svg></div><div class="signal__mask"><svg class="w-rest" focusable="false"></svg></div>';
    stage.prepend(wave);
    const [maskA, maskB] = wave.children;
    const [svgA, svgB] = $$("svg", wave);

    let W = 0;
    let H = 0;
    const tx = (v) => `translateX(${v}px)`;
    // Each moving part with its offset at the start and at the end of the
    // line: the said copy is uncovered from the left as the unsaid copy is
    // covered, and the playhead rides the edge between them.
    const parts = () => [[maskA, -W, 0], [svgA, W, 0], [maskB, 0, W], [svgB, 0, -W], [head, 0, W]];
    const place = (x) => parts().forEach(([el, a, b]) => { el.style.transform = tx(a + ((b - a) * x) / W); });

    const build = () => {
      const r = stage.getBoundingClientRect();
      W = Math.round(r.width);
      H = Math.round(r.height);
      if (!W || !H) return;
      const pitch = W < 560 ? 4.5 : 6;
      const bw = W < 560 ? 2.25 : 3;
      const n = Math.floor(W / pitch);
      let seed = 20261018;
      const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const bars = { h: "", a: "", g: "" };
      for (let i = 0; i < n; i++) {
        const tt = ((i + 0.5) / n) * total;
        const seg = segAt(tt);
        let amp = 0;
        if (!seg.gap) {
          const edge = Math.max(0, Math.min(1, (tt - seg.start) / 0.3, (seg.end - tt) / 0.3));
          const syllable = 0.5 + 0.5 * Math.abs(Math.sin(tt * 4.6 + seg.start * 3));
          const phrase = 0.72 + 0.28 * Math.sin(tt * 1.3 + seg.start);
          amp = edge * syllable * phrase * (0.42 + 0.58 * rnd());
          if (seg.who === "agent") amp *= 0.92;
        }
        const h = Math.max(2, amp * H);
        const x = i * pitch + (pitch - bw) / 2;
        bars[seg.gap ? "g" : seg.who === "agent" ? "a" : "h"] += `<rect x="${x.toFixed(2)}" y="${((H - h) / 2).toFixed(2)}" width="${bw}" height="${h.toFixed(2)}" rx="${bw / 2}"/>`;
      }
      [svgA, svgB].forEach((svg) => {
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.innerHTML =
          `<g style="fill:var(--ink);opacity:.72">${bars.h}</g>` +
          `<g style="fill:var(--ink);opacity:.38">${bars.g}</g><g style="fill:var(--signal)">${bars.a}</g>`;
      });
    };

    const stamp = (s) => {
      const m = Math.floor(s / 60);
      const sec = (s - m * 60).toFixed(1).padStart(4, "0");
      return `${String(m).padStart(2, "0")}:${sec}`;
    };

    const scheduleUrl = fig.dataset.signalSchedule || "";
    const ctaPhrase = "book 30 minutes";
    const linkify = (rawText) => {
      const safe = esc(rawText);
      if (!scheduleUrl) return safe;
      const i = safe.toLowerCase().indexOf(ctaPhrase);
      if (i < 0) return safe;
      return `${safe.slice(0, i)}<a class="signal__cta" href="${esc(scheduleUrl)}" rel="noopener">${safe.slice(i, i + ctaPhrase.length)}</a>${safe.slice(i + ctaPhrase.length)}`;
    };
    const said = (seg) => `<b>${esc(seg.who === "agent" ? "Agent" : seg.who)}</b>“${seg.who === "agent" ? linkify(seg.text) : esc(seg.text)}”`;
    const METER = '<span class="signal__meter"><i></i></span>';
    const paint = (el, seg) => {
      if (!seg) {
        el.className = "signal__text";
        el.textContent = text.dataset.default;
      } else if (seg.gap) {
        const len = seg.end - seg.start;
        el.className = `signal__text is-gap${len >= TURN ? " is-over" : ""}`;
        el.innerHTML = `<span class="signal__meter" style="--p:${Math.min(1, len / TURN)}"><i></i></span>${esc(seg.text || "Pause")}`;
      } else {
        el.className = `signal__text${seg.who === "agent" ? " is-agent" : ""}`;
        el.innerHTML = said(seg);
      }
    };
    let cur = null;
    const caption = (seg) => {
      if (seg === cur) return;
      cur = seg;
      fig.classList.toggle("is-agent", Boolean(seg && seg.who === "agent"));
      paint(text, seg);
      stage.setAttribute("aria-valuetext", !seg ? text.dataset.default : seg.gap ? seg.text || "Pause" : `${seg.who === "agent" ? "Agent" : seg.who}: ${seg.text}`);
    };
    // Live caption: words stream in as the line is spoken, then the line stays
    // through the gap after it, where a meter fills toward the turn threshold.
    // The whole line is laid out up front (unsaid words transparent), so
    // nothing reflows as the words arrive.
    let liveLine = null;
    let wordEls = [];
    let shown = 0;
    const liveCaption = (seg, tt) => {
      cur = undefined;
      const line = seg.gap ? segs[segs.indexOf(seg) - 1] : seg;
      fig.classList.toggle("is-agent", line.who === "agent");
      if (line !== liveLine) {
        liveLine = line;
        shown = 0;
        const ws = line.text.split(" ");
        const last = ws.length - 1;
        text.className = `signal__text is-live${line.who === "agent" ? " is-agent" : ""}`;
        let ctaStart = -1;
        let ctaEnd = -1;
        if (line.who === "agent" && scheduleUrl) {
          const phraseWords = ctaPhrase.split(" ");
          for (let i = 0; i <= ws.length - phraseWords.length; i++) {
            const match = phraseWords.every((pw, j) => ws[i + j].toLowerCase().replace(/[^a-z0-9]/g, "") === pw);
            if (match) { ctaStart = i; ctaEnd = i + phraseWords.length - 1; break; }
          }
        }
        const rendered = ws.map((w, i) => {
          const span = `<span class="w">${i ? "" : "“"}${esc(w)}${i === last ? "”" : ""}</span>`;
          if (i === ctaStart && i === ctaEnd) return `<a class="signal__cta" href="${esc(scheduleUrl)}" rel="noopener">${span}</a>`;
          if (i === ctaStart) return `<a class="signal__cta" href="${esc(scheduleUrl)}" rel="noopener">${span}`;
          if (i === ctaEnd) return `${span}</a>`;
          return span;
        }).join(" ");
        text.innerHTML = `<b>${esc(line.who === "agent" ? "Agent" : line.who)}</b>${rendered}${METER}`;
        wordEls = $$(".w", text);
      }
      // Words land across the first 70% of the line: quick, like speech.
      const n = seg.gap ? wordEls.length : Math.ceil((wordEls.length * (tt - seg.start)) / ((seg.end - seg.start) * 0.7));
      for (; shown < Math.min(n, wordEls.length); shown++) wordEls[shown].classList.add("is-said");
      const into = seg.gap ? tt - seg.start : -1;
      text.classList.toggle("is-wait", into >= 0);
      text.classList.toggle("is-over", into >= TURN);
      text.lastChild.style.setProperty("--p", into >= 0 ? Math.min(1, into / TURN).toFixed(3) : "0");
    };
    // Reserve the height of the longest line at this width, so scrubbing
    // never moves the page below the figure.
    const fitCaption = () => {
      const probe = d.createElement("span");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;width:${text.getBoundingClientRect().width}px`;
      text.parentNode.append(probe);
      let max = 0;
      const measure = () => { max = Math.max(max, probe.getBoundingClientRect().height); };
      [null, ...segs].forEach((seg) => {
        paint(probe, seg);
        measure();
        if (seg && !seg.gap) { probe.className += " is-live"; probe.innerHTML += METER; measure(); }
      });
      probe.remove();
      text.style.minHeight = `${Math.ceil(max)}px`;
    };

    // During playback (`live`) the wave and playhead are already moving as
    // animations; this then only keeps the timestamp and caption in step.
    const show = (x, live) => {
      if (!W) return;
      x = Math.max(0, Math.min(W, x));
      if (!live) place(x);
      const tt = (x / W) * total;
      time.textContent = stamp(tt);
      time.style.transform = x < 32 ? "translate(0, -6px)" : x > W - 32 ? "translate(-100%, -6px)" : "";
      if (live) return liveCaption(segAt(Math.min(live, total - 0.001)), live);
      stage.setAttribute("aria-valuenow", tt.toFixed(1));
      caption(segAt(Math.min(tt, total - 0.001)));
    };
    const reset = () => {
      fig.classList.remove("is-scrub", "is-agent");
      if (W) place(W);
      caption(null);
    };

    /* Playback */
    const ICON = {
      pause: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2v8M8.5 2v8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
      play: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.2v7.6L9.8 6z" fill="currentColor"/></svg>',
      replay: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6a3.8 3.8 0 1 0 1.1-2.7M2.2 1.6v2.2h2.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    };
    // One state, mirrored to data-state so CSS, tests and agents can read it:
    // idle -> playing <-> paused | held -> ended -> (Replay) playing.
    // "held" is a pause the visitor didn't ask for: off screen or tab hidden.
    let state = "idle";
    fig.dataset.state = state;
    const go = (next) => { state = next; fig.dataset.state = next; setBtn(); };
    let pt = 0;
    let from = 0;
    let anims = [];
    let rafP = 0;
    let doneTimer = 0;
    const setBtn = () => {
      const [k, label] = state === "playing" ? ["pause", "Pause"] : state === "ended" ? ["replay", "Replay"] : ["play", pt > 0 ? "Resume" : "Play"];
      btn.innerHTML = `${ICON[k]}<span>${label}</span>`;
      btn.setAttribute("aria-label", `${label} the illustrated conversation`);
    };
    // The animations are the clock: they run off the main thread, and each
    // frame here reads how far they have got.
    const sync = () => { if (anims.length) pt = Math.min(total, from + (anims[0].currentTime || 0) / 1000); };
    const frame = () => {
      if (state !== "playing") return;
      sync();
      if (pt >= total) return finish();
      show((pt / total) * W, pt);
      rafP = requestAnimationFrame(frame);
    };
    const halt = () => { sync(); anims.forEach((a) => a.cancel()); anims = []; };
    const play = () => {
      clearTimeout(doneTimer);
      halt();
      if (state === "ended") pt = 0;
      liveLine = null;
      fig.classList.add("is-scrub");
      from = pt;
      const timing = { duration: (total - pt) * 1000, easing: "linear", fill: "forwards" };
      anims = parts().map(([el, a, b]) => el.animate({ transform: [tx(a + ((b - a) * pt) / total), tx(b)] }, timing));
      cancelAnimationFrame(rafP);
      rafP = requestAnimationFrame(frame);
      go("playing");
    };
    const stop = (next) => { cancelAnimationFrame(rafP); halt(); place((pt / total) * W); go(next); };
    const finish = () => {
      stop("ended");
      // Rest on the last line a moment, then hand the figure back (unless the
      // visitor is hovering the figure, e.g. to click "book 30 minutes").
      doneTimer = setTimeout(() => {
        if (state !== "playing" && !stage.matches(":focus-visible") && !fig.matches(":hover")) reset();
      }, 3200);
    };
    fig.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse" && state === "ended" && !stage.matches(":focus-visible")) reset();
    });
    // Any direct handling of the figure takes over from playback.
    const takeOver = () => { clearTimeout(doneTimer); if (state === "playing" || state === "held") stop("paused"); };

    let raf = 0;
    const move = (e) => {
      takeOver();
      const x = e.clientX - stage.getBoundingClientRect().left;
      fig.classList.add("is-scrub");
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => show(x));
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") { try { stage.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
      move(e);
    });
    stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !stage.matches(":focus-visible")) reset(); });
    // Touch keeps the last line on screen after the finger lifts, so it can be read.

    // Keyboard: a slider that steps one turn (or pause) at a time.
    stage.removeAttribute("aria-hidden");
    stage.tabIndex = 0;
    stage.setAttribute("role", "slider");
    stage.setAttribute("aria-valuemin", "0");
    stage.setAttribute("aria-valuemax", total.toFixed(1));
    stage.setAttribute("aria-valuenow", "0");
    let ki = -1;
    const goTo = (i) => {
      ki = Math.max(0, Math.min(segs.length - 1, i));
      const s = segs[ki];
      fig.classList.add("is-scrub");
      show((((s.start + s.end) / 2) / total) * W);
    };
    stage.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, PageDown: 3, ArrowLeft: -1, ArrowUp: -1, PageUp: -3 }[e.key];
      if (step) goTo((ki < 0 ? (step > 0 ? -1 : segs.length) : ki) + step);
      else if (e.key === "Home") goTo(0);
      else if (e.key === "End") goTo(segs.length - 1);
      else return;
      e.preventDefault();
    });
    stage.addEventListener("focus", () => { if (ki < 0 && stage.matches(":focus-visible")) { takeOver(); goTo(0); } });
    stage.addEventListener("blur", () => { ki = -1; reset(); });

    build();
    reset();
    fitCaption();
    d.fonts.ready.then(fitCaption);
    let rt = 0;
    // The observer reports once on observe(); the stage was just built at that size.
    new ResizeObserver(([en]) => {
      if (Math.round(en.contentRect.width) === W && Math.round(en.contentRect.height) === H) return;
      cancelAnimationFrame(rt);
      // The animations hold pixel offsets, so playback restarts at the new width.
      rt = requestAnimationFrame(() => {
        const on = state === "playing";
        if (on) stop("held");
        build();
        if (on) play(); else reset();
        fitCaption();
      });
    }).observe(stage);

    btn.hidden = false;
    setBtn();
    btn.addEventListener("click", () => { if (state === "playing") stop("paused"); else play(); });
    // Plays by itself once, when on screen; never under reduced motion.
    // Leaving the screen or hiding the tab holds it; coming back resumes.
    if (!reduced.matches) {
      let started = false;
      let inView = false;
      const io = new IntersectionObserver(([en]) => {
        inView = en.isIntersecting;
        if (inView) {
          // If the visitor scrolled past or switched tabs during the delay, hold
          // the first play for their return instead of playing it unseen.
          if (!started) {
            started = true;
            setTimeout(() => {
              if (state !== "idle" || fig.matches(":hover") || d.activeElement === stage) return;
              if (inView && !d.hidden) play(); else go("held");
            }, 900);
          } else if (state === "held") play();
        } else if (state === "playing") stop("held");
      }, { threshold: 0.6 });
      io.observe(fig);
      d.addEventListener("visibilitychange", () => {
        if (d.hidden && state === "playing") stop("held");
        else if (!d.hidden && state === "held" && inView) play();
      });
    }
  }

  /* ------------------------------------------------------------ career timeline */

  function timeline() {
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
    const fit = () => bars.forEach((b) => {
      const lab = $(".tl__label", b);
      b.style.width = "";
      b.classList.remove("is-tight");
      const need = lab.offsetWidth + 16;
      if (need <= b.clientWidth) return;
      const row = b.style.getPropertyValue("--row");
      const end = b.offsetLeft + b.offsetWidth;
      const next = Math.min(b.parentElement.clientWidth, ...bars
        .filter((o) => o.parentElement === b.parentElement && o.style.getPropertyValue("--row") === row && o.offsetLeft >= end)
        .map((o) => o.offsetLeft));
      if (b.offsetLeft + need + 4 <= next) b.style.width = `${need}px`;
      else b.classList.add("is-tight");
    });
    fit();
    new ResizeObserver(fit).observe(tl);
    d.fonts.ready.then(fit);

    // On narrow screens the chart scrolls; start at "now".
    requestAnimationFrame(() => { if (scroller.scrollWidth > scroller.clientWidth + 4) scroller.scrollLeft = scroller.scrollWidth; });

    const light = (id, on) => { const en = id && d.getElementById(id); if (en) en.classList.toggle("is-lit", on); };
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

  /* ------------------------------------------------------------ projects index */

  function projectsIndex() {
    const list = $("[data-plist]");
    if (!list) return;
    const slides = $$("[data-slide]");
    const descs = $$("[data-desc]");
    const no = $("[data-viewer-no]");
    const viewerLink = $("[data-viewer-link]");
    let active = null;

    const activate = (a) => {
      if (!a || a === active) return;
      if (active) active.classList.remove("is-active");
      a.classList.add("is-active");
      active = a;
      const i = Number(a.dataset.preview);
      slides.forEach((s) => s.classList.toggle("is-on", Number(s.dataset.slide) === i));
      descs.forEach((s) => s.classList.toggle("is-on", Number(s.dataset.desc) === i));
      if (no) no.textContent = String(i + 1).padStart(2, "0");
      if (viewerLink) {
        viewerLink.setAttribute("href", a.getAttribute("href"));
        viewerLink.dataset.preview = a.dataset.preview;
      }
    };
    list.addEventListener("pointerover", (e) => {
      const a = e.target.closest(".prow__link");
      if (a) { activate(a); list.classList.add("is-hovering"); }
    });
    list.addEventListener("pointerleave", () => list.classList.remove("is-hovering"));
    list.addEventListener("focusin", (e) => activate(e.target.closest(".prow__link")));
    activate($(".prow__link", list));

    const nav = $("[data-filters]");
    if (!nav) return;
    const btns = $$("[data-filter]", nav);
    const rows = $$(".prow", list);
    const apply = (cat, push) => {
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === cat)));
      let k = 0;
      rows.forEach((r) => {
        const show = cat === "all" || r.dataset.cat === cat;
        r.classList.toggle("is-hidden", !show);
        if (show && !reduced.matches) {
          r.style.animation = "none";
          void r.offsetWidth;
          r.style.animation = `rise .4s var(--ease) ${k++ * 35}ms both`;
        }
      });
      const first = rows.find((r) => !r.classList.contains("is-hidden"));
      if (first) activate($(".prow__link", first));
      const track = $("[data-track]", nav);
      if (track) track.dispatchEvent(new Event("track:update"));
      if (push) history.replaceState(null, "", cat === "all" ? location.pathname : `#${cat}`);
    };
    btns.forEach((b) => b.addEventListener("click", () => apply(b.dataset.filter, true)));
    const h = location.hash.slice(1);
    if (btns.some((b) => b.dataset.filter === h)) apply(h, false);
  }

  /* ------------------------------------------------------------ view transitions */

  // The image you click travels into the case-study hero. Only one element
  // per page may carry the name, so it moves to the clicked card's image.
  function vtLinks() {
    if (!("onpagereveal" in window)) return;
    d.addEventListener("click", (e) => {
      const a = e.target.closest("[data-vt-link]");
      if (!a || !plain(e)) return;
      let img = $("img", a);
      if ((a.classList.contains("prow__link") || a.hasAttribute("data-viewer-link")) && matchMedia("(min-width: 64em)").matches) {
        img = $(`[data-slide="${a.dataset.preview}"] img`);
      }
      if (!img) return;
      $$("img").forEach((el) => { if (el.style.viewTransitionName) el.style.viewTransitionName = ""; });
      img.style.viewTransitionName = "hero-media";
    });
    addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      $$("[data-vt-link] img").forEach((el) => { el.style.viewTransitionName = ""; });
      const hero = $(".cs__img");
      if (hero) hero.style.viewTransitionName = "hero-media";
    });
  }

  /* ------------------------------------------------------------ case-study contents */

  function toc() {
    const box = $("[data-toc]");
    const prose = $("[data-prose]");
    if (!box || !prose) return;
    const hs = $$(":scope > h2[id]", prose);
    if (hs.length < 2) return;
    const list = $("[data-toc-list]", box);
    list.innerHTML = hs.map((h) => `<li><a href="#${esc(h.id)}">${esc(h.textContent)}</a></li>`).join("");
    const line = d.createElement("span");
    line.className = "toc__line";
    line.setAttribute("aria-hidden", "true");
    list.append(line);
    box.hidden = false;
    const links = $$("a", list);
    let last = -2;
    const setActive = (i) => {
      if (i === last) return;
      last = i;
      links.forEach((a, j) => {
        a.classList.toggle("is-active", i === j);
        if (i === j) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
      const a = links[i];
      if (a) {
        line.style.transform = `translateY(${a.offsetTop}px) scaleY(${a.offsetHeight})`;
        line.classList.add("is-on");
      } else line.classList.remove("is-on");
    };
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const y = innerHeight * 0.32;
        let idx = -1;
        hs.forEach((h, i) => { if (h.getBoundingClientRect().top < y) idx = i; });
        setActive(idx);
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------------------------------------ media */

  function videos() {
    d.addEventListener("click", (e) => {
      const a = e.target.closest("[data-video-id]");
      if (!a || !plain(e)) return;
      e.preventDefault();
      const frame = d.createElement("div");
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
    const vids = $$("video[data-deferred-video]");
    if (!vids.length) return;
    vids.forEach((v) => {
      const box = d.createElement("div");
      const btn = d.createElement("button");
      box.className = "loop";
      btn.type = "button";
      btn.className = "loop__btn mono";
      const sync = () => {
        const on = !v.paused;
        btn.textContent = on ? "Pause" : "Play";
        btn.setAttribute("aria-label", on ? "Pause clip" : "Play clip");
        box.classList.toggle("is-paused", !on);
      };
      btn.addEventListener("click", () => {
        if (v.paused) { delete v.dataset.held; v.play().catch(sync); }
        else { v.dataset.held = ""; v.pause(); }
      });
      v.addEventListener("click", () => btn.click());
      v.addEventListener("play", sync);
      v.addEventListener("pause", sync);
      v.removeAttribute("controls");
      v.before(box);
      box.append(v, btn);
      sync();
    });
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) {
        if (v.preload === "none") v.preload = "auto";
        if (v.dataset.autoplay === "true" && !reduced.matches && !("held" in v.dataset)) v.play().catch(() => {});
      } else if (!v.paused) v.pause();
    }), { rootMargin: "120px 0px" });
    vids.forEach((v) => io.observe(v));
  }

  /* ------------------------------------------------------- cover film */

  // The cover film plays muted and loops, but it is longer than five
  // seconds, so it gets a pause control. Attach its source only near the
  // viewport or on Play; reduced-motion visitors always start it manually.
  // The first play opens at data-start, past the film's near-black opening
  // second; later loops still run from 0, so the seam stays invisible.
  function cover() {
    const fig = $("[data-cover]");
    if (!fig) return;
    const v = $("[data-cover-video]", fig);
    const btn = $("[data-cover-toggle]", fig);
    const scrub = $("[data-cover-scrub]", fig);
    const prog = $("[data-cover-progress]", fig);
    const ICON = {
      pause: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2v8M8.5 2v8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
      play: '<svg class="i" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.2v7.6L9.8 6z" fill="currentColor"/></svg>',
    };
    let raf = 0;
    const paint = (ratio) => { if (prog) prog.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`; };
    const tick = () => {
      if (v.duration) paint(v.currentTime / v.duration);
      if (!v.paused && !v.ended) raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      const playing = !v.paused && !v.ended;
      btn.innerHTML = `${ICON[playing ? "pause" : "play"]}<span>${playing ? "Pause" : "Play"}</span>`;
      btn.setAttribute("aria-label", playing ? "Pause the cover film" : "Play the cover film");
      btn.setAttribute("aria-pressed", String(playing));
      cancelAnimationFrame(raf);
      if (playing) raf = requestAnimationFrame(tick);
    };
    const ensureSource = () => {
      const sources = $$("source[data-src]", v);
      if (!sources.length) return false;
      sources.forEach((s) => { s.src = s.dataset.src; delete s.dataset.src; });
      v.load();
      return true;
    };
    const play = () => {
      const loaded = ensureSource();
      const start = +v.dataset.start || 0;
      if (loaded && start) v.addEventListener("loadedmetadata", () => { if (v.currentTime < start) v.currentTime = start; }, { once: true });
      v.play().catch(sync);
    };
    const toggle = () => {
      if (v.paused) { delete v.dataset.held; play(); }
      else { v.dataset.held = ""; v.pause(); }
    };

    if (scrub) {
      let dragging = false;
      const seekAt = (e) => {
        const r = scrub.getBoundingClientRect();
        if (!r.width) return;
        const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        paint(ratio);
        const apply = () => { if (v.duration) v.currentTime = ratio * v.duration; };
        if (ensureSource()) v.addEventListener("loadedmetadata", apply, { once: true });
        else if (v.readyState >= 1) apply();
      };
      scrub.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        dragging = true;
        try { scrub.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        seekAt(e);
      });
      scrub.addEventListener("pointermove", (e) => { if (dragging) seekAt(e); });
      const end = () => { dragging = false; };
      scrub.addEventListener("pointerup", end);
      scrub.addEventListener("pointercancel", end);
    }

    v.addEventListener("play", sync);
    v.addEventListener("pause", sync);
    v.addEventListener("click", toggle);
    btn.addEventListener("click", toggle);

    new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { if (!("held" in v.dataset) && !reduced.matches) play(); }
      else if (!v.paused) v.pause();
    }), { rootMargin: "120px 0px" }).observe(v);
    sync();
  }

  /* ------------------------------------------------------------ footer: your turn */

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

  /* ------------------------------------------------------------ copy email */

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

  /* ------------------------------------------------------------ ⌘K */

  function cmdk() {
    const dataEl = $("#cmdk-data");
    if (!dataEl) return;
    let data;
    try { data = JSON.parse(dataEl.textContent); } catch { return; }
    // A hello for the people who look here.
    console.log(`Hi. ⌘K (or Ctrl+K) opens the command menu. Say hello: ${data.email}`);

    const arrow = '<svg class="i cmdk__go" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h11M9.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const search = '<svg class="i" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12.5 12.5l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

    // Contact leads: it's what most visitors open the menu to find.
    const commands = [
      { group: "Contact", label: "Book a 30-minute call", keys: "calendly meeting schedule", url: data.schedule, ext: true },
      { group: "Contact", label: "Send an email", keys: "contact mail", meta: data.email, url: `mailto:${data.email}` },
      { group: "Contact", label: "Copy email address", keys: "contact mail", done: "Copied", run: () => copyText(data.email, "Email address copied") },
      { group: "Contact", label: "Open résumé (PDF)", keys: "resume cv download", url: data.resume },
      ...data.pages.map((p) => ({ group: "Pages", label: p.label, url: p.url })),
      ...data.projects.map((p) => ({ group: "Projects", label: p.label, url: p.url, meta: p.meta })),
      ...(data.publications || []).map((p) => ({ group: "Publications", label: p.label, url: p.url, meta: p.meta, keys: p.keys, ext: /^https?:/.test(p.url) })),
      ...data.posts.map((p) => ({ group: "Writing", label: p.label, url: p.url, meta: p.meta, ext: true })),
      { group: "Actions", label: () => (currentTheme() === "dark" ? "Switch to light theme" : "Switch to dark theme"), keys: "theme dark light mode toggle", run: () => toggleTheme() },
      ...data.profiles.map((p) => ({ group: "Elsewhere", label: p.label, url: p.url, ext: true })),
    ].map((c) => {
      const labelText = typeof c.label === "function" ? "Switch theme" : c.label;
      return { ...c, hay: `${labelText} ${c.group} ${c.meta || ""} ${c.keys || ""}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") };
    });

    let dlg;
    let input;
    let list;
    let shown = [];
    let active = 0;

    const build = () => {
      dlg = d.createElement("dialog");
      dlg.className = "cmdk";
      dlg.setAttribute("aria-label", "Command menu");
      dlg.innerHTML =
        `<div class="cmdk__field">${search}<input class="cmdk__input" type="text" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list" placeholder="Search pages, projects, writing…" autocomplete="off" spellcheck="false" aria-label="Search the site"></div>` +
        '<ul class="cmdk__list" id="cmdk-list" role="listbox" aria-label="Results"></ul>' +
        '<div class="cmdk__foot"><span><kbd>↑↓</kbd> Move</span><span><kbd>↵</kbd> Open</span><span><kbd>Esc</kbd> Close</span></div>';
      d.body.append(dlg);
      // On a phone the keyboard covers part of the window; size the menu to what is left.
      const vv = window.visualViewport;
      if (vv) {
        const fit = () => dlg.style.setProperty("--vvh", `${vv.height}px`);
        fit();
        vv.addEventListener("resize", fit);
      }
      input = $(".cmdk__input", dlg);
      list = $(".cmdk__list", dlg);
      input.addEventListener("input", render);
      input.addEventListener("keydown", onKey);
      list.addEventListener("click", (e) => { const li = e.target.closest('[role="option"]'); if (li) run(shown[Number(li.dataset.i)], e); });
      list.addEventListener("pointermove", (e) => { const li = e.target.closest('[role="option"]'); if (li && Number(li.dataset.i) !== active) setActive(Number(li.dataset.i), false); });
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    };

    const mark = (label, q) => {
      if (!q) return esc(label);
      const i = label.toLowerCase().indexOf(q);
      return i < 0 ? esc(label) : `${esc(label.slice(0, i))}<mark>${esc(label.slice(i, i + q.length))}</mark>${esc(label.slice(i + q.length))}`;
    };

    function render() {
      const q = input.value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      const words = q.split(/\s+/).filter(Boolean);
      const textOf = (c) => (typeof c.label === "function" ? c.label() : c.label);
      shown = commands.filter((c) => words.every((w) => c.hay.includes(w)));
      if (q) shown.sort((a, b) => (textOf(b).toLowerCase().startsWith(q) - textOf(a).toLowerCase().startsWith(q)));
      if (!shown.length) {
        list.innerHTML = `<li class="cmdk__empty" role="presentation">Nothing matches “${esc(input.value)}”.</li>`;
        input.removeAttribute("aria-activedescendant");
        return;
      }
      let html = "";
      let group = "";
      shown.forEach((c, i) => {
        if (!q && c.group !== group) { group = c.group; html += `<li class="cmdk__group" role="presentation">${esc(group)}</li>`; }
        html += `<li class="cmdk__item" role="option" id="cmdk-${i}" data-i="${i}" aria-selected="false"><span>${mark(textOf(c), words[0])}</span>${c.meta ? `<span class="cmdk__meta">${esc(c.meta)}</span>` : ""}${arrow}</li>`;
      });
      list.innerHTML = html;
      setActive(0, true);
    }

    function setActive(i, scroll) {
      if (!shown.length) return;
      active = (i + shown.length) % shown.length;
      $$('[role="option"]', list).forEach((li) => li.setAttribute("aria-selected", String(Number(li.dataset.i) === active)));
      input.setAttribute("aria-activedescendant", `cmdk-${active}`);
      if (scroll !== false) { const el = $(`#cmdk-${active}`, list); if (el) el.scrollIntoView({ block: "nearest" }); }
    }

    function onKey(e) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Home" && shown.length) { e.preventDefault(); setActive(0); }
      else if (e.key === "End" && shown.length) { e.preventDefault(); setActive(shown.length - 1); }
      else if (e.key === "Enter" && shown[active]) { e.preventDefault(); run(shown[active], e); }
    }

    function run(c, e) {
      if (!c) return;
      // A command with a `done` label confirms in its own row before the menu closes.
      if (c.done) {
        c.run().then((ok) => {
          if (ok) $(`#cmdk-${shown.indexOf(c)} span`, list).textContent = c.done;
          setTimeout(() => dlg.close(), ok ? 650 : 0);
        });
        return;
      }
      if (c.run) { dlg.close(); setTimeout(() => c.run(), 80); return; }
      const newTab = c.ext || (e && (e.metaKey || e.ctrlKey));
      dlg.close();
      if (newTab && !c.url.startsWith("mailto:")) window.open(c.url, "_blank", "noopener");
      else location.href = c.url;
    }

    function open() {
      if (!dlg) build();
      if (dlg.open) return;
      input.value = "";
      render();
      dlg.showModal();
      input.focus();
    }

    // The header button; its hint names the shortcut this platform uses.
    const mac = /mac|iphone|ipad/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "");
    $$("[data-cmdk-open]").forEach((b) => b.addEventListener("click", open));
    if (!mac) $$("[data-cmdk-keys]").forEach((k) => { k.textContent = "Ctrl K"; });

    d.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dlg && dlg.open) dlg.close(); else open();
      }
    });
  }

  /* ------------------------------------------------------------ local time */

  function localTime() {
    const els = $$("[data-local-time]");
    if (!els.length || typeof Intl === "undefined") return;
    const render = () => {
      const now = new Date();
      els.forEach((el) => {
        try {
          const t = new Intl.DateTimeFormat("en-US", {
            timeZone: el.dataset.localTime,
            hour: "numeric",
            minute: "2-digit",
            timeZoneName: "short",
          }).format(now);
          el.textContent = ` · ${t}`;
        } catch { /* unsupported tz */ }
      });
    };
    render();
    setInterval(render, 30000);
  }

  /* ------------------------------------------------------------ go */

  // These only wire up listeners, so they run right away.
  theme();
  menu();
  vtLinks();
  videos();
  copy();
  cmdk();
  cover();
  localTime();

  // These measure the page. Reading geometry before the first frame would
  // force the browser to do the whole initial layout inside this script, so
  // they wait until it has been laid out and painted once.
  requestAnimationFrame(() => setTimeout(() => {
    header();
    projectsIndex();
    sectionSpy();
    tracks();
    signal();
    turn();
    timeline();
    toc();
  }, 0));
})();
