/**
 * The visitor's one message, threaded through every chapter.
 * Stored in sessionStorage so it survives navigation between
 * the exhibition and the assignment pages, and broadcast via
 * a CustomEvent so every chapter updates live while typing.
 */

export const MESSAGE_KEY = 'secured:message';
export const DEFAULT_MESSAGE = 'Meet me by the north door at noon.';

export function getMessage(): string {
  try {
    return sessionStorage.getItem(MESSAGE_KEY) || DEFAULT_MESSAGE;
  } catch {
    return DEFAULT_MESSAGE;
  }
}

export function setMessage(value: string) {
  const clean = value.trim().slice(0, 160);
  try {
    if (clean) sessionStorage.setItem(MESSAGE_KEY, clean);
    else sessionStorage.removeItem(MESSAGE_KEY);
  } catch {
    /* storage unavailable (private mode) — in-memory event still fires */
  }
  window.dispatchEvent(new CustomEvent('secured:message', { detail: clean || DEFAULT_MESSAGE }));
}

export function onMessage(fn: (msg: string) => void) {
  window.addEventListener('secured:message', (e) => {
    fn((e as CustomEvent<string>).detail);
  });
}

/** Render the message into every [data-message] element on the page. */
export function bindMessageEchoes() {
  const apply = (msg: string) => {
    document.querySelectorAll('[data-message]').forEach((el) => {
      el.textContent = msg;
    });
  };
  apply(getMessage());
  onMessage(apply);
}
