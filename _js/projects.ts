import { $, $$, root } from "./dom.ts";

const rows = $$(HTMLElement, ".prow");
const links = $$(HTMLAnchorElement, ".prow__link");
const buttons = $$(HTMLButtonElement, "[data-filter]");
const slides = $$(HTMLElement, "[data-slide]");
const captions = $$(HTMLElement, "[data-desc]");
const viewer = $(HTMLAnchorElement, "[data-viewer-link]");
const section = $(HTMLElement, ".pindex");

function preview(link: HTMLAnchorElement) {
  const index = links.indexOf(link);
  for (const [i, el] of links.entries()) el.classList.toggle("is-active", i === index);
  for (const els of [slides, captions]) for (const [i, el] of els.entries()) el.classList.toggle("is-on", i === index);
  viewer.href = link.href;
  viewer.dataset.preview = String(index);
}

function filter(previous?: string | null) {
  const hash = location.hash.slice(1);
  const category = buttons.some((button) => button.dataset.filter === hash) ? hash : "all";
  root.dataset.projects = category;
  section.ariaLabel = category === "all" ? "All projects" : `${category.charAt(0).toUpperCase()}${category.slice(1)} projects`;
  for (const button of buttons) button.ariaPressed = String(button.dataset.filter === category);
  const visible = links.filter((_, i) => category === "all" || rows[i]?.dataset.cat === category);
  const link = visible.find((a) => a.href === previous) ?? visible[0];
  if (link) preview(link);
}

for (const link of links) for (const event of ["pointerenter", "focus"]) link.addEventListener(event, () => preview(link));

for (const button of buttons) {
  button.addEventListener("click", () => {
    if (button.ariaPressed === "true") return;
    const category = button.dataset.filter;
    history.pushState(null, "", category === "all" ? location.pathname + location.search : `#${category}`);
    filter();
    $(HTMLElement, "[data-plist]").animate({ opacity: [0, 1] }, { duration: 160, easing: "ease-out" });
  });
}
addEventListener("popstate", () => filter());
// Coming back from a case study, preview the project you left.
filter("navigation" in window && navigation.activation?.navigationType === "traverse" ? navigation.activation.from?.url : null);
