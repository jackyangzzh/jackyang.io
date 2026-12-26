import { $, $$, esc } from "./dom.js";

export function cmdk({ currentTheme, toggleTheme, copyText, announce, closeMenu }) {
  const dataEl = $("#cmdk-data");
  if (!dataEl) return;
  let data;
  try { data = JSON.parse(dataEl.textContent); } catch { return; }
  // A hello for the people who look here.
  console.log(`Hi. ⌘K (or Ctrl+K) opens the command menu. Say hello: ${data.email}`);

  const arrow = '<svg class="i cmdk__go" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h11M9.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const search = '<svg class="i" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12.5 12.5l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

  const normalize = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // Contact leads: it's what most visitors open the menu to find.
  function buildCommands() {
    return [
      { group: "Contact", label: "Book a 30-minute call", keys: "calendly meeting schedule", url: data.schedule, ext: true },
      { group: "Contact", label: "Send an email", keys: "contact mail", meta: data.email, url: `mailto:${data.email}` },
      { group: "Contact", label: "Copy email address", keys: "contact mail", copy: data.email },
      { group: "Contact", label: "Open résumé (PDF)", keys: "resume cv download", url: data.resume },
      ...data.pages.map((p) => ({ group: "Pages", label: p.label, url: p.url })),
      { group: "Pages", label: "Showreel", url: data.showreel, keys: "selected work video reel demo" },
      { group: "Pages", label: "Conversation waveform", url: data.conversation, keys: "turn-taking timing pauses speaking demo" },
      { group: "Pages", label: "Colophon", url: data.colophon, keys: "design colors palette akira donda amangiri typography font archivo" },
      ...data.projects.map((p) => ({ group: "Projects", ...p })),
      ...data.experience.map((p) => ({ group: "Experience", ...p })),
      ...(data.publications || []).map((p) => ({ group: "Publications", label: p.label, url: p.url, meta: p.meta, keys: p.keys, ext: /^https?:/.test(p.url) })),
      ...data.posts.map((p) => ({ group: "Writing", label: p.label, url: p.url, meta: p.meta, ext: true })),
      { group: "Actions", label: () => (currentTheme() === "dark" ? "Switch to light theme" : "Switch to dark theme"), keys: "theme dark light mode toggle", run: () => toggleTheme() },
      ...data.profiles.map((p) => ({ group: "Elsewhere", label: p.label, url: p.url, ext: true })),
    ].map((c) => {
      const labelText = typeof c.label === "function" ? "Switch theme" : c.label;
      const title = normalize(labelText);
      const hay = normalize(`${title} ${c.group} ${c.meta || ""} ${c.keys || ""}`);
      return { ...c, title, hay, terms: hay.split(/[^\p{L}\p{N}]+/u) };
    });
  }

  let commands;
  let dlg;
  let input;
  let list;
  let shown = [];
  let active = 0;

  const build = () => {
    commands = buildCommands();
    dlg = document.createElement("dialog");
    dlg.className = "cmdk";
    dlg.setAttribute("aria-label", "Command menu");
    dlg.innerHTML =
      `<div class="cmdk__field">${search}<input class="cmdk__input" type="text" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list" placeholder="Search the site…" autocomplete="off" spellcheck="false" aria-label="Search the site"></div>` +
      '<ul class="cmdk__list" id="cmdk-list" role="listbox" aria-label="Results"></ul>' +
      '<p class="sr-only" aria-live="polite"></p><div class="cmdk__foot"><span><kbd>↑↓</kbd> Move</span><span><kbd>↵</kbd> Open</span><span><kbd>Esc</kbd> Close</span></div>';
    document.body.append(dlg);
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
    const q = normalize(input.value.trim());
    const words = q.split(/\s+/).filter(Boolean);
    const textOf = (c) => (typeof c.label === "function" ? c.label() : c.label);
    // A short query like “AI” should find Teams AI before “email”.
    const score = c => {
      if (c.title === q) return 5;
      if (c.title.startsWith(q)) return 4;
      if (words.every(w => c.terms.includes(w))) return c.title.includes(q) ? 3 : 2;
      return c.title.includes(q) ? 1 : 0;
    };
    shown = commands.filter(c => words.every(w => c.hay.includes(w)));
    if (q) shown.sort((a, b) => score(b) - score(a));
    const status = $("[aria-live]", dlg);
    list.hidden = !shown.length;
    input.setAttribute("aria-expanded", String(!list.hidden));
    status.className = list.hidden ? "cmdk__empty" : "sr-only";
    status.textContent = list.hidden ? `No results for ${input.value}` : "";
    if (!shown.length) {
      list.replaceChildren();
      input.removeAttribute("aria-activedescendant");
      return;
    }
    let html = "";
    let group = "";
    shown.forEach((c, i) => {
      if (!q && c.group !== group) { group = c.group; html += `<li class="cmdk__group" role="presentation">${esc(group)}</li>`; }
      html += `<li class="cmdk__item" role="option" id="cmdk-${i}" data-i="${i}" aria-selected="false"><span>${mark(textOf(c), words[0])}</span>${c.meta ? `<span class="cmdk__meta">${esc(c.meta).replace("@", "@<wbr>")}</span>` : ""}${arrow}</li>`;
    });
    list.innerHTML = html;
    setActive(0, true);
  }

  function setActive(i, scroll = true) {
    if (!shown.length) return;
    document.getElementById(`cmdk-${active}`)?.setAttribute("aria-selected", "false");
    active = (i + shown.length) % shown.length;
    const option = document.getElementById(`cmdk-${active}`);
    option.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", option.id);
    if (scroll) option.scrollIntoView({ block: "nearest" });
  }

  function onKey(e) {
    if (e.isComposing) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
    else if (e.key === "Home" && shown.length) { e.preventDefault(); setActive(0); }
    else if (e.key === "End" && shown.length) { e.preventDefault(); setActive(shown.length - 1); }
    else if (e.key === "Enter" && shown[active]) { e.preventDefault(); run(shown[active], e); }
  }

  async function run(c, e) {
    if (!c) return;
    if (c.copy) {
      // The visitor may change the search while a clipboard prompt is open.
      const label = $(`#cmdk-${shown.indexOf(c)} span`, list);
      const copied = await copyText(c.copy, "Email address copied");
      if (!dlg.open || !label.isConnected) return;
      if (!copied) {
        input.value = c.copy;
        render();
        input.select();
        announce("Clipboard unavailable. Email address selected for manual copying.");
        return;
      }
      label.textContent = "Copied";
      setTimeout(() => { if (label.isConnected) dlg.close(); }, 650);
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
    closeMenu?.();
    input.value = "";
    render();
    dlg.showModal();
    list.scrollTop = 0;
    input.focus();
  }

  // The header button; its hint names the shortcut this platform uses.
  const mac = /mac|iphone|ipad/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "");
  $$("[data-cmdk-open]").forEach(b => {
    b.addEventListener("click", open);
    b.hidden = false;
  });
  if (!mac) $$("[data-cmdk-keys]").forEach((k) => { k.textContent = "Ctrl K"; });

  document.addEventListener("keydown", (e) => {
    if (!e.isComposing && (e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (dlg && dlg.open) dlg.close(); else open();
    }
  });
}
