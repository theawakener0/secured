import { getMessage, onMessage } from './message';
import type { FilamentField } from './filaments';

/** Chapter 01 — HTTP vs HTTPS toggle over a shared filament field. */
export function initChannel(fields: Map<HTMLCanvasElement, FilamentField>) {
  const root = document.querySelector<HTMLElement>('#channel');
  const canvas = document.querySelector<HTMLCanvasElement>('#channel-canvas');
  if (!root || !canvas) return;
  const rootEl: HTMLElement = root;
  const field = fields.get(canvas);

  const httpBtn = root.querySelector<HTMLButtonElement>('#ch-http');
  const httpsBtn = root.querySelector<HTMLButtonElement>('#ch-https');
  const packetEl = root.querySelector<HTMLElement>('#ch-packet');
  const packetLabel = root.querySelector<HTMLElement>('#ch-packet-label');
  const noteEl = root.querySelector<HTMLElement>('#ch-mode-note');
  const seeHttp = root.querySelector<HTMLElement>('#ch-see-http');
  const seeHttps = root.querySelector<HTMLElement>('#ch-see-https');

  let mode: 'http' | 'https' = 'https';

  function packetText(m: 'http' | 'https', msg: string) {
    if (m === 'http') {
      return {
        label: 'With HTTP: the sentence is readable in transit',
        text: `GET /message HTTP/1.1   Host: museum.example\n“${msg}”`,
      };
    }
    return {
      label: 'With HTTPS: payload protected by TLS record keys',
      text: '▮▮▮ ▮▮▮▮▮▮▮ ▮▮▮▮▮▮ ▮▮▮▮▮▮▮▮ ▮▮▮.\n(payload protected by TLS record keys)',
    };
  }

  function apply(msg = getMessage()) {
    const { label, text } = packetText(mode, msg);
    if (packetEl) packetEl.textContent = text;
    if (packetLabel) packetLabel.textContent = label;
    const isHttps = mode === 'https';
    httpBtn?.setAttribute('aria-pressed', String(!isHttps));
    httpsBtn?.setAttribute('aria-pressed', String(isHttps));
    seeHttp?.classList.toggle('is-dimmed', isHttps);
    seeHttps?.classList.toggle('is-dimmed', !isHttps);
    if (noteEl) {
      noteEl.textContent = isHttps
        ? 'HTTP sends your sentence exactly as written. HTTPS sends the same sentence using TLS, so the words are not readable in transit. The destination, timing, and size of the message are still visible.'
        : 'With HTTP, the sentence is sent exactly as written. Anyone on the network path can read it, copy it, or change it.';
    }
    field?.setOptions(
      isHttps
        ? { density: 22, speed: 0.055, turbulence: 0.55, crimsonRatio: 0.3, amplitude: 0.8 }
        : { density: 30, speed: 0.11, turbulence: 1.35, crimsonRatio: 0.05, amplitude: 1.15 }
    );
    rootEl.dataset.mode = mode;
  }

  httpBtn?.addEventListener('click', () => { mode = 'http'; apply(); });
  httpsBtn?.addEventListener('click', () => { mode = 'https'; apply(); });
  onMessage((msg) => apply(msg));
  apply();
}
