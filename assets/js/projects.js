import { $, $$, root } from "./lib/dom.js";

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
    if (a && a !== active) activate(a);
  });
  list.addEventListener("focusin", (e) => activate(e.target.closest(".prow__link")));

  const nav = $("[data-filters]");
  const buttons = $$("[data-filter]", nav);
  const rows = $$(".prow", list);

  function apply(category, previous) {
    root.dataset.projects = category;
    buttons.forEach(button => button.setAttribute("aria-pressed", button.dataset.filter === category));
    const visible = rows.filter(row => category === "all" || row.dataset.cat === category);
    const links = visible.map((row, i) => {
      $(".prow__no", row).textContent = String(i + 1).padStart(2, "0");
      return $(".prow__link", row);
    });
    activate(links.find(link => link.href === previous) || links[0]);
    total.textContent = "/ " + String(visible.length).padStart(2, "0");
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
  apply(initial || "all", previous);
}

projectsIndex();
