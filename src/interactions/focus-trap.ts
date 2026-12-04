import type { KeyboardEvent } from "react";

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), iframe, video[controls], audio[controls], [tabindex="0"]';

export function getFocusableElements(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (element) =>
      element.getClientRects().length > 0 && !element.closest("[inert]"),
  );
}

/**
 * Keeps Tab inside `root`; used by overlay frames whose backdrop blocks the
 * conversation behind them.
 */
export function trapTabKey(
  root: HTMLElement,
  event: KeyboardEvent<HTMLElement>,
): void {
  if (event.key !== "Tab") return;
  const focusable = getFocusableElements(root);
  const first = focusable[0],
    last = focusable[focusable.length - 1];
  const active = document.activeElement;
  // Removal can focus a status with tabindex=-1. Include that position when
  // deciding whether Tab would cross the frame's boundary.
  const direction = event.shiftKey
    ? Node.DOCUMENT_POSITION_PRECEDING
    : Node.DOCUMENT_POSITION_FOLLOWING;
  if (
    active &&
    !focusable.some((element) =>
      Boolean(active.compareDocumentPosition(element) & direction),
    )
  ) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}

/**
 * A form field owns Escape (its menus, its draft). With nothing of its own
 * open, an Escape there must not reach a non-modal panel: closing the whole
 * panel is not what a person editing a field means. The full-screen modal is
 * a dialog, which Escape leaves from anywhere.
 */
const TEXT_INPUT_TYPES = ["text", "search", "email", "url", "tel", "password", "number", "date", "time", "datetime-local", "month", "week"];
const FIELD_SELECTOR = [
  // Inputs people type in; a checkbox, radio or button input is not a field
  // that owns Escape.
  "input:not([type])",
  ...TEXT_INPUT_TYPES.map((type) => `input[type="${type}"]`),
  "textarea",
  "select",
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[role="combobox"]',
  '[role="textbox"]',
  '[role="searchbox"]',
  '[role="spinbutton"]',
  '[role="slider"]',
].join(", ");
export const isFieldTarget = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest(FIELD_SELECTOR);
