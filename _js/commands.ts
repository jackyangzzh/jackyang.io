import { COPIED, NOT_COPIED, announce, copyEmail } from "./copy.ts";
import { $, $$ } from "./dom.ts";

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replaceAll(/[\u0300-\u036F]/g, "");

// Each row is a real link or button, so running one is a click.
function read(row: HTMLElement) {
  const label = $(HTMLElement, "span", row);
  const text = normalize(`${row.textContent} ${row.dataset.keys}`);
  return { row, label, title: normalize(label.textContent), text, words: new Set(text.split(/[^\p{L}\p{N}]+/u)) };
}
type Command = ReturnType<typeof read>;

// A short query like "AI" should find Teams AI before "email".
const score = ({ title, words }: Command, query: string, terms: string[]) =>
  Number(title === query) * 8 + Number(title.startsWith(query)) * 4 + Number(terms.every((term) => words.has(term))) * 2 + Number(title.includes(query));

function foldRange(text: string, term: string): [number, number] | undefined {
  const starts: number[] = [];
  let folded = "";
  for (let i = 0; i < text.length; i++) {
    const part = normalize(text[i] ?? "");
    for (let j = 0; j < part.length; j++) starts.push(i);
    folded += part;
  }
  const at = folded.indexOf(term);
  if (at < 0) return;
  return [starts[at] ?? 0, starts[at + term.length] ?? text.length];
}

function highlight(label: HTMLElement, term: string) {
  const text = label.textContent;
  const range = term ? foldRange(text, term) : undefined;
  if (!range) return label.replaceChildren(text);
  const [from, to] = range;
  const mark = document.createElement("mark");
  mark.textContent = text.slice(from, to);
  label.replaceChildren(text.slice(0, from), mark, text.slice(to));
}

export function commands(closeMenu: () => void) {
  const dialog = $(HTMLDialogElement, ".cmdk");
  const input = $(HTMLInputElement, "input", dialog);
  const list = $(HTMLElement, ".cmdk__list", dialog);
  const status = $(HTMLElement, "[aria-live]", dialog);
  const copyRow = $(HTMLElement, "[data-copy]", list);
  const rows = [...list.children];
  const all = $$(HTMLElement, "[role=option]", list).map(read);
  let shown = all;
  let active = 0;

  function select(index: number, scroll: ScrollLogicalPosition | null = "nearest") {
    active = (index + shown.length) % shown.length;
    for (const [i, { row }] of shown.entries()) row.ariaSelected = String(i === active);
    const row = shown[active]?.row;
    if (!row) return input.removeAttribute("aria-activedescendant");
    input.setAttribute("aria-activedescendant", row.id);
    if (scroll) row.scrollIntoView({ block: scroll });
  }

  function render() {
    const query = normalize(input.value.trim());
    const terms = query.split(/\s+/);
    shown = all.filter(({ text }) => terms.every((term) => text.includes(term)));
    if (query) shown.sort((a, b) => score(b, query, terms) - score(a, query, terms));
    for (const { label } of shown) highlight(label, terms[0] ?? "");
    list.replaceChildren(...(query ? shown.map(({ row }) => row) : rows));
    list.hidden = !shown.length;
    input.ariaExpanded = String(!list.hidden);
    status.className = list.hidden ? "cmdk__empty" : "sr-only";
    status.textContent = list.hidden ? `No results for “${input.value}”. Try a project name or topic.` : "";
    select(0);
  }

  async function copy() {
    const asked = input.value;
    const email = copyRow.dataset.copy ?? "";
    const copied = await copyEmail(email);
    // The visitor may change the search while a clipboard prompt is open.
    if (!dialog.open || input.value !== asked) return;
    announce(copied ? COPIED : NOT_COPIED);
    copyRow.classList.toggle("is-done", copied);
    if (copied) return void setTimeout(() => { if (input.value === asked) dialog.close(); }, 650);
    input.value = email;
    render();
    input.select();
  }

  function show() {
    closeMenu();
    input.value = "";
    copyRow.classList.remove("is-done");
    render();
    dialog.showModal();
    list.scrollTop = 0;
  }

  // On a phone the keyboard covers part of the window; fit what is left.
  const fit = () => {
    const height = visualViewport?.height ?? innerHeight;
    dialog.style.setProperty("--vvh", `${height}px`);
    dialog.classList.toggle("is-short", height < 320);
  };
  visualViewport?.addEventListener("resize", fit);
  fit();

  for (const command of all) {
    command.row.addEventListener("pointermove", () => { if (shown[active] !== command) select(shown.indexOf(command), null); });
    command.row.addEventListener("click", () => { if (command.row === copyRow) void copy(); else dialog.close(); });
  }
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  input.addEventListener("input", render);
  input.addEventListener("keydown", (e) => {
    if (e.isComposing || !shown.length) return;
    const index = new Map([["ArrowDown", active + 1], ["ArrowUp", active - 1], ["Home", 0], ["End", -1]]).get(e.key);
    if (index !== undefined) select(index);
    else if (e.key === "Enter") shown[active]?.row.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: e.metaKey, ctrlKey: e.ctrlKey }));
    else return;
    e.preventDefault();
  });
  document.addEventListener("keydown", (e) => {
    if (e.isComposing || e.altKey || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
    e.preventDefault();
    if (dialog.open) dialog.close();
    else show();
  });

  const button = $(HTMLButtonElement, "[data-cmdk-open]");
  button.addEventListener("click", show);
  button.hidden = false;
  if (!/mac|iphone|ipad/i.test(navigator.platform)) $(HTMLElement, "[data-cmdk-keys]").textContent = "Ctrl K";
  // A hello for the people who look here.
  console.log("Hi. ⌘K (or Ctrl+K) opens the command menu. Say hello:", copyRow.dataset.copy);
}
