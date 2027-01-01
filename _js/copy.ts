import { $, $$ } from "./dom.ts";

// An open modal makes the rest of the page inert, so it speaks for itself.
export function announce(message: string) {
  const region = $(HTMLElement, document.querySelector("dialog[open]") ? "dialog [aria-live]" : "body > [aria-live]");
  region.textContent = "";
  setTimeout(() => { region.textContent = message; }, 60);
}

export async function copyEmail(email: string) {
  try {
    await navigator.clipboard.writeText(email);
    return true;
  } catch {
    return false;
  }
}

export const COPIED = "Email address copied";
export const NOT_COPIED = "Clipboard unavailable. Email address selected for manual copying.";

export function copyButtons() {
  for (const button of $$(HTMLButtonElement, ".copy")) {
    let timer = 0;
    button.disabled = false;
    const copy = async () => {
      const copied = await copyEmail(button.dataset.copy ?? "");
      clearTimeout(timer);
      button.classList.toggle("is-done", copied);
      announce(copied ? COPIED : NOT_COPIED);
      if (copied) timer = setTimeout(() => button.classList.remove("is-done"), 1600);
      else if (button.previousElementSibling) getSelection()?.selectAllChildren(button.previousElementSibling);
    };
    button.addEventListener("click", () => void copy());
  }
}
