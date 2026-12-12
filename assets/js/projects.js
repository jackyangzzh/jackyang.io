import { $, $$, root, reduced, afterPaint } from "./lib/dom.js";

function projectsIndex() {
  const list = $("[data-plist]");
  if (!list) return;
  let active = $(".prow__link", list);
  if (!active) return;
  const slides = $$("[data-slide]");
  const descs = $$("[data-desc]");
  const counter = $("[data-viewer-no]");
  const total = $(".viewer__of");
  const viewerLink = $("[data-viewer-link]");
  active.classList.add("is-active");

  function highlight(link, on) {
    const index = Number(link.dataset.preview);
    link.classList.toggle("is-active", on);
    slides[index].classList.toggle("is-on", on);
    descs[index].classList.toggle("is-on", on);
  }

  function activate(link) {
    if (!link) return;
    counter.textContent = $(".prow__no", link).textContent;
    if (link === active) return;
    highlight(active, false);
    active = link;
    highlight(link, true);
    viewerLink.setAttribute("href", link.getAttribute("href"));
    viewerLink.dataset.preview = link.dataset.preview;
  }

  list.addEventListener("pointerover", (e) => {
    const a = e.target.closest(".prow__link");
    if (a) { activate(a); list.classList.add("is-hovering"); }
  });
  list.addEventListener("pointerleave", () => list.classList.remove("is-hovering"));
  list.addEventListener("focusin", (e) => activate(e.target.closest(".prow__link")));

  const nav = $("[data-filters]");
  const buttons = $$("[data-filter]", nav);
  const track = $("[data-track]", nav);
  const rows = $$(".prow", list);

  function apply(category, animate = true, previous) {
    root.dataset.projects = category;
    buttons.forEach(button => button.setAttribute("aria-pressed", button.dataset.filter === category));
    const visible = rows.filter(row => category === "all" || row.dataset.cat === category);
    const links = visible.map((row, i) => {
      $(".prow__no", row).textContent = String(i + 1).padStart(2, "0");
      return $(".prow__link", row);
    });
    activate(links.find(link => link.href === previous) || links[0]);
    total.textContent = "/ " + String(visible.length).padStart(2, "0");

    if (animate && !reduced.matches) {
      // Restart the stagger with one layout read for the entire list.
      visible.forEach(row => { row.style.animation = "none"; });
      void list.offsetWidth;
      visible.forEach((row, index) => {
        row.style.animation = `rise .4s var(--ease) ${index * 35}ms both`;
      });
    }
    track.dispatchEvent(new Event("track:update"));
  }

  function fromHash() {
    const hash = location.hash.slice(1);
    return buttons.find(button => button.dataset.filter === hash)?.dataset.filter;
  }

  buttons.forEach(button => button.addEventListener("click", () => {
    const category = button.dataset.filter;
    apply(category);
    history.replaceState(null, "", category === "all" ? location.pathname : `#${category}`);
  }));
  addEventListener("hashchange", () => apply(fromHash() || "all"));
  const initial = fromHash();
  const activation = window.navigation?.activation;
  const previous = activation?.navigationType === "traverse" ? activation.from?.url : null;
  apply(initial || "all", Boolean(initial) && !previous, previous);
}

afterPaint(projectsIndex);
