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
        label: 'On the wire — readable by anyone in between',
        text: `GET /message HTTP/1.1   Host: museum.example\n“${msg}”`,
      };
    }
    return {
      label: 'On the wire — envelope visible, letter sealed',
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
        ? 'HTTPS wraps the same conversation in TLS. The words become unreadable in transit — but the fact, size and timing of the journey remain.'
        : 'Plain HTTP sends your sentence as it is written. Anyone positioned along the path — a network, a provider, a shared Wi-Fi — can read it, copy it, or alter it.';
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
