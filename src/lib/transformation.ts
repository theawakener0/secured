import { getMessage, onMessage } from './message';

/**
 * Chapter 04 — slider turns the visitor's sentence into apparent noise.
 * Deterministic per-character scrambling so text settles back exactly.
 * Explicitly an artistic analogy: no keys, no AEAD, nothing cryptographic
 * happens here (labelled as such on the page, per RFC 8446 §5 reply).
 */

const NOISE = '▮▮◆◇✕#%&@/\\|~*+=<>^░▒§¶©®†‡•·:;';

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function noiseChar(seedKey: string, ch: string): string {
  const v = hashStr(seedKey + ch);
  return NOISE[Math.floor(v * NOISE.length) % NOISE.length];
}

export function initTransformation() {
  const root = document.querySelector<HTMLElement>('#transformation');
  if (!root) return;

  const slider = root.querySelector<HTMLInputElement>('#tr-slider');
  const display = root.querySelector<HTMLElement>('#tr-display');
  const monoLine = root.querySelector<HTMLElement>('#tr-mono');
  const stateLabel = root.querySelector<HTMLElement>('#tr-state');
  if (!slider || !display) return;
  const displayEl: HTMLElement = display;
  const rootEl: HTMLElement = root;

  let amount = 0.35; // 0 readable … 1 noise

  function scrambleChar(ch: string, i: number, a: number): string {
    if (ch === ' ') return ' ';
    const threshold = hashStr(`tr-${i}-${ch}`);
    if (threshold < a) return noiseChar(`tr-${i}`, ch);
    return ch;
  }

  function apply(msg = getMessage()) {
    const chars = [...msg];
    const out = chars.map((ch, i) => scrambleChar(ch, i, amount)).join('');
    displayEl.textContent = out;
    displayEl.dataset.amount = String(amount);
    rootEl.style.setProperty('--tr-amount', String(amount));

    if (monoLine) {
      // bytes-ish view: hex pairs of the *scrambled* demo string
      monoLine.textContent = [...out]
        .slice(0, 48)
        .map((c) => c.codePointAt(0)?.toString(16).padStart(2, '0') ?? '3f')
        .join(' ');
    }
    if (stateLabel) {
      stateLabel.textContent =
        amount < 0.08 ? 'The text is readable.'
        : amount < 0.55 ? 'The text is partly readable.'
        : amount < 0.92 ? 'The text is mostly unreadable.'
        : 'The text looks like noise. Here, moving the slider back makes it readable again.';
    }
    // spans carry per-char opacity falloff for a more sculptural feel on desktop:
    // (kept simple/textContent for screen readers; the visual scramble is the text itself)
  }

  slider.addEventListener('input', () => {
    amount = Number(slider.value) / 100;
    apply();
  });

  onMessage((msg) => apply(msg));
  apply();
}
