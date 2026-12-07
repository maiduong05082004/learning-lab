/** Keyboard shortcuts of the Learn screen (P13). */

/** Rating keys of a flipped flashcard: 1 Quên rồi, 2 Hơi khó, 3 Nhớ ổn, 4 Quá dễ (SM-2 quality 1/3/4/5). */
export const RATING_KEYS: Record<string, number> = { "1": 1, "2": 3, "3": 4, "4": 5 };

/** Quiz option for a key: 1–4 or A–D (either case); null for any other key. */
export function optionIndexForKey(key: string): number | null {
  if (/^[1-4]$/.test(key)) return Number(key) - 1;
  const letter = key.toLowerCase();
  if (/^[a-d]$/.test(letter)) return letter.charCodeAt(0) - 97;
  return null;
}

export const isNextKey = (key: string) => key === "Enter" || key === "ArrowRight" || key === " ";
export const isFlipKey = (key: string) => key === " " || key === "Enter";

/** The button or link that the mouse or a finger pressed last. Tab forgets it: focus then came from the keyboard. */
let clickedControl: unknown = null;

/**
 * Starts remembering which control was focused by a click (call once, when the app starts, so that a click on the
 * bottom bar before the Learn screen opens counts too). Chrome marks such a control `:focus-visible` as soon as a key
 * is pressed, so the CSS pseudo-class cannot tell a clicked button from one reached with Tab.
 */
export function trackClickedControl(): () => void {
  const onPointerDown = (e: PointerEvent) => {
    clickedControl = e.target instanceof Element ? e.target.closest("button, a") : null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Tab") clickedControl = null;
  };
  window.addEventListener("pointerdown", onPointerDown, true);
  window.addEventListener("keydown", onKeyDown, true);
  return () => {
    window.removeEventListener("pointerdown", onPointerDown, true);
    window.removeEventListener("keydown", onKeyDown, true);
  };
}

type KeyPress = Pick<KeyboardEvent, "key" | "repeat" | "altKey" | "ctrlKey" | "metaKey" | "preventDefault"> & {
  target: EventTarget | null;
};

/**
 * Whether the Learn shortcuts should handle this key press. They leave alone held-down repeats, combinations with
 * modifiers, typing in a field, and Space/Enter on a control reached with Tab (the browser presses that control).
 * Space/Enter on a control that was clicked belongs to the card instead: its default is prevented here, otherwise
 * the browser would press that control again (the queue filter would reload and wipe the round, review P13 M1).
 */
export function claimShortcutKey(e: KeyPress, clicked: unknown = clickedControl): boolean {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return false;
  const el = e.target as { tagName?: string; isContentEditable?: boolean } | null;
  const tag = el?.tagName ?? "";
  if (el?.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return false;
  if ((e.key === " " || e.key === "Enter") && (tag === "BUTTON" || tag === "A")) {
    if (el !== clicked) return false;
    e.preventDefault();
  }
  return true;
}
