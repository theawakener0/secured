import { reducedMotion } from './filaments';

export interface HandshakeStep {
  name: string;
  direction: 'none' | 'c2s' | 's2c' | 'both';
  dirLabel: string;
  encryption: 'plaintext' | 'handshake-encrypted' | 'application-encrypted' | 'none';
  encryptionLabel: string;
  title: string;
  body: string;
  wire: string[];
  rfc: string;
}

/**
 * Full TLS 1.3 handshake (RFC 8446 §2 Fig. 1), certificate-based,
 * 1-RTT, no PSK / 0-RTT / HelloRetryRequest — those are labelled
 * as out of scope in the exhibition copy. Everything after the
 * ServerHello is encrypted (§1.2).
 */
export const STEPS: HandshakeStep[] = [
  {
    name: 'Before it begins',
    direction: 'none',
    dirLabel: 'No message has been sent yet',
    encryption: 'none',
    encryptionLabel: 'Two strangers, one open channel',
    title: 'Two strangers, in public.',
    body: 'A client and a server have never met, and anyone on the network between them can listen. Before a single word of your message can travel safely, they must agree on how to protect it — and the server must prove who it is. That negotiation is the handshake.',
    wire: ['your message: still only in the client’s hands'],
    rfc: 'RFC 8446 §2',
  },
  {
    name: 'ClientHello',
    direction: 'c2s',
    dirLabel: 'Client → Server',
    encryption: 'plaintext',
    encryptionLabel: 'Plaintext — anyone can read this',
    title: 'The client says hello, out loud.',
    body: 'The client opens with its versions, cipher suites, and an ephemeral key share — one half of a secret that does not exist yet. It also names the server it wants (server_name / SNI), which in classic TLS 1.3 is often readable by anyone listening. Nothing here is secret, and that is by design.',
    wire: ['ClientHello', 'random', 'supported_versions · cipher_suites', 'key_share — ephemeral public share', 'signature_algorithms', 'server_name (SNI) — often plaintext *'],
    rfc: 'RFC 8446 §4.1.2 · §4.2.8',
  },
  {
    name: 'ServerHello',
    direction: 's2c',
    dirLabel: 'Server → Client',
    encryption: 'plaintext',
    encryptionLabel: 'Plaintext — the last public message',
    title: 'The server answers, and chooses.',
    body: 'The server picks the version and cipher, and returns its own ephemeral key share. From the two shares, both sides now derive the same secrets — an eavesdropper who saw both shares cannot. From this moment on, every handshake message is encrypted.',
    wire: ['ServerHello', 'chosen version · cipher_suite', 'key_share — server’s ephemeral share', '→ both sides derive handshake secrets (HKDF)'],
    rfc: 'RFC 8446 §4.1.3 · §7.1',
  },
  {
    name: 'EncryptedExtensions',
    direction: 's2c',
    dirLabel: 'Server → Client',
    encryption: 'handshake-encrypted',
    encryptionLabel: 'Encrypted — handshake traffic secret',
    title: 'Now, under cover.',
    body: 'Everything from here is encrypted with keys already derived. The EncryptedExtensions carry the remaining negotiated parameters — such as which application protocol was agreed — tucked inside the protection. In TLS 1.2 some of this travelled in the clear; in 1.3 it does not.',
    wire: ['{ EncryptedExtensions }', 'negotiated extensions, protected'],
    rfc: 'RFC 8446 §4.3.1',
  },
  {
    name: 'Certificate',
    direction: 's2c',
    dirLabel: 'Server → Client',
    encryption: 'handshake-encrypted',
    encryptionLabel: 'Encrypted — handshake traffic secret',
    title: 'The server shows its papers.',
    body: 'The server presents its certificate chain: its own certificate first, issued by an intermediate authority, chained upward. The client checks the signatures, the domain name, and the validity dates — the subject of Chapter Three. A certificate can be copied, though. Showing it is not yet proof.',
    wire: ['{ Certificate }', 'server certificate → intermediate(s) → …', 'trust anchor held separately by the client'],
    rfc: 'RFC 8446 §4.4.2',
  },
  {
    name: 'CertificateVerify',
    direction: 's2c',
    dirLabel: 'Server → Client',
    encryption: 'handshake-encrypted',
    encryptionLabel: 'Encrypted — handshake traffic secret',
    title: '…and proves it holds the key.',
    body: 'Now the server signs a hash of the whole handshake so far, using the private key that matches its certificate. Anyone can copy a certificate; only the real server can sign like this, live, over this exact conversation. That signature is the proof of possession.',
    wire: ['{ CertificateVerify }', 'signature_algorithm', 'signature over Transcript-Hash(…, Certificate)'],
    rfc: 'RFC 8446 §4.4.3 · §4.4.1',
  },
  {
    name: 'Finished — server',
    direction: 's2c',
    dirLabel: 'Server → Client',
    encryption: 'handshake-encrypted',
    encryptionLabel: 'Encrypted — handshake traffic secret',
    title: 'The server seals its side.',
    body: 'The server’s Finished is a keyed hash over every message exchanged so far. If anyone tampered with a single byte on the way — a version, a key share, a certificate — this check fails and the connection dies. Integrity, proven in both directions.',
    wire: ['{ Finished }', 'verify_data — MAC over the transcript hash'],
    rfc: 'RFC 8446 §4.4.4',
  },
  {
    name: 'Finished — client',
    direction: 'c2s',
    dirLabel: 'Client → Server',
    encryption: 'handshake-encrypted',
    encryptionLabel: 'Encrypted — handshake traffic secret',
    title: 'The client seals its side.',
    body: 'The client answers with its own Finished, computed the same way over the same transcript. Both sides now hold matching application traffic secrets, derived separately for each direction. The handshake is complete — the channel is open.',
    wire: ['{ Finished }', 'verify_data — client’s proof over the transcript', '→ application traffic secrets established'],
    rfc: 'RFC 8446 §4.4.4 · §7.1',
  },
  {
    name: 'Application data',
    direction: 'both',
    dirLabel: 'Both ways — after the handshake',
    encryption: 'application-encrypted',
    encryptionLabel: 'Encrypted — application traffic secret',
    title: 'Now your sentence can travel.',
    body: 'This is no longer the handshake — it is what the handshake was for. Your message crosses inside AEAD- protected records, confidential and tamper-evident, each with its own nonce. An observer still sees that something moved, how much, and when. Chapter One returns to exactly that.',
    wire: ['[ Application Data ]', 'AEAD records · fresh nonce per record', '* epilogue: not a handshake message'],
    rfc: 'RFC 8446 §5 · §5.2–5.3',
  },
];

const CLIENT_POS = { x: 150, y: 104 };
const SERVER_POS = { x: 650, y: 104 };

export function initHandshake() {
  const root = document.querySelector<HTMLElement>('#handshake');
  if (!root) return;

  const $ = <T extends HTMLElement = HTMLElement>(sel: string) =>
    root.querySelector<T>(sel);
  const titleEl = $('#hs-step-title');
  const bodyEl = $('#hs-step-body');
  const nameEl = $('#hs-step-name');
  const indexEl = $('#hs-step-index');
  const dirEl = $('#hs-direction');
  const encEl = $('#hs-encryption');
  const wireEl = $('#hs-wire');
  const rfcEl = $('#hs-rfc');
  const prevBtn = $<HTMLButtonElement>('#hs-prev');
  const nextBtn = $<HTMLButtonElement>('#hs-next');
  const playBtn = $<HTMLButtonElement>('#hs-play');
  const scrub = $<HTMLInputElement>('#hs-scrub');
  const packet = $('#hs-packet');
  const packet2 = $('#hs-packet-2');
  const packetLabel = $('#hs-packet-label');
  const clientForm = $('#hs-client-form');
  const serverForm = $('#hs-server-form');
  const announce = $('#hs-announce');
  const msgEls = root.querySelectorAll<SVGGElement>('.hs-msg');
  const phaseEls = root.querySelectorAll<SVGElement>('.hs-phase');
  const stepBtnEls = root.querySelectorAll<HTMLButtonElement>('[data-hs-step-btn]');

  let step = 0;
  let playing = false;
  let playTimer: number | undefined;
  let packetRaf = 0;
  let packetAnim: { from: { x: number; y: number }; to: { x: number; y: number }; start: number } | null = null;

  const reduced = reducedMotion();

  function packetVisibleFor(s: HandshakeStep) {
    return s.direction !== 'none';
  }

  function placePacket(x: number, y: number, encrypted: boolean) {
    if (!packet) return;
    packet.setAttribute('transform', `translate(${x} ${y})`);
    packet.classList.toggle('is-encrypted', encrypted);
    packet.style.opacity = packetVisibleFor(STEPS[step]) ? '1' : '0';
    if (packet2) {
      packet2.style.opacity = STEPS[step].direction === 'both' ? '1' : '0';
      packet2.classList.toggle('is-encrypted', true);
    }
  }

  function animatePacket() {
    const s = STEPS[step];
    if (!packet || s.direction === 'none') {
      if (packet) packet.style.opacity = '0';
      if (packet2) packet2.style.opacity = '0';
      if (packetLabel) packetLabel.textContent = '';
      return;
    }
    const dir = s.direction === 'c2s' ? { from: CLIENT_POS, to: SERVER_POS }
      : s.direction === 's2c' ? { from: SERVER_POS, to: CLIENT_POS }
      : { from: CLIENT_POS, to: SERVER_POS };
    const encrypted = s.encryption !== 'plaintext';

    if (packetLabel) packetLabel.textContent = s.name;

    if (reduced) {
      placePacket(dir.to.x, dir.to.y, encrypted);
      if (packet2 && s.direction === 'both') {
        packet2.setAttribute('transform', `translate(${SERVER_POS.x} ${SERVER_POS.y})`);
      }
      return;
    }

    cancelAnimationFrame(packetRaf);
    const DURATION = 1500;
    packetAnim = { from: dir.from, to: dir.to, start: performance.now() };
    const tick = (now: number) => {
      if (!packetAnim) return;
      const p = Math.min(1, (now - packetAnim.start) / DURATION);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const x = packetAnim.from.x + (packetAnim.to.x - packetAnim.from.x) * eased;
      const y = packetAnim.from.y + (packetAnim.to.y - packetAnim.from.y) * eased - Math.sin(eased * Math.PI) * 26;
      placePacket(x, y, encrypted);
      if (packet2 && s.direction === 'both') {
        const p2 = Math.max(0, Math.min(1, p - 0.25) / 0.75);
        const e2 = p2 < 0.5 ? 2 * p2 * p2 : 1 - Math.pow(-2 * p2 + 2, 2) / 2;
        const x2 = SERVER_POS.x + (CLIENT_POS.x - SERVER_POS.x) * e2;
        const y2 = SERVER_POS.y + (CLIENT_POS.y - SERVER_POS.y) * e2 - Math.sin(e2 * Math.PI) * 26;
        packet2.setAttribute('transform', `translate(${x2} ${y2})`);
      }
      if (p < 1) packetRaf = requestAnimationFrame(tick);
    };
    packetRaf = requestAnimationFrame(tick);
  }

  function render(animate = true) {
    const s = STEPS[step];
    if (titleEl) titleEl.textContent = s.title;
    if (bodyEl) bodyEl.textContent = s.body;
    if (nameEl) nameEl.textContent = s.name;
    if (indexEl) indexEl.textContent = `${String(step).padStart(2, '0')} / ${String(STEPS.length - 1).padStart(2, '0')}`;
    if (dirEl) dirEl.textContent = s.dirLabel;
    if (encEl) {
      encEl.textContent = s.encryptionLabel;
      encEl.dataset.state = s.encryption;
    }
    if (wireEl) {
      wireEl.innerHTML = s.wire.map((w) => `<li>${w}</li>`).join('');
    }
    if (rfcEl) rfcEl.textContent = s.rfc;

    // restart editorial fade
    const panel = $('#hs-panel');
    if (panel && !reduced) {
      panel.classList.remove('hs-panel-in');
      void panel.offsetWidth;
      panel.classList.add('hs-panel-in');
    }

    // forms: highlight sender (and receiver for the epilogue)
    clientForm?.classList.toggle('is-sending', s.direction === 'c2s' || s.direction === 'both');
    clientForm?.classList.toggle('is-receiving', s.direction === 's2c' || s.direction === 'both');
    serverForm?.classList.toggle('is-sending', s.direction === 's2c' || s.direction === 'both');
    serverForm?.classList.toggle('is-receiving', s.direction === 'c2s' || s.direction === 'both');

    // sequence diagram sync
    msgEls.forEach((el) => {
      const i = Number(el.dataset.step);
      el.classList.toggle('is-active', i === step);
      el.classList.toggle('is-done', i < step);
    });
    phaseEls.forEach((el) => {
      const [a, b] = (el.dataset.range ?? '0-0').split('-').map(Number);
      el.classList.toggle('is-active', step >= a && step <= b);
    });
    stepBtnEls.forEach((btn, i) => {
      btn.classList.toggle('is-active', i === step);
      btn.setAttribute('aria-current', i === step ? 'true' : 'false');
    });

    if (prevBtn) prevBtn.disabled = step === 0;
    if (nextBtn) nextBtn.disabled = step === STEPS.length - 1;
    if (scrub) scrub.value = String(step);
    if (announce) announce.textContent = `Step ${step + 1} of ${STEPS.length}: ${s.name}. ${s.dirLabel}. ${s.encryptionLabel}.`;

    if (animate) animatePacket();
    else {
      const s2 = STEPS[step];
      if (s2.direction !== 'none') {
        const to = s2.direction === 's2c' ? CLIENT_POS : SERVER_POS;
        placePacket(to.x, to.y, s2.encryption !== 'plaintext');
      } else {
        placePacket(CLIENT_POS.x, CLIENT_POS.y, false);
      }
    }
  }

  function goTo(n: number, animate = true) {
    step = Math.max(0, Math.min(STEPS.length - 1, n));
    render(animate);
  }

  function stopPlay() {
    playing = false;
    window.clearInterval(playTimer);
    playBtn?.setAttribute('aria-pressed', 'false');
    if (playBtn) playBtn.textContent = 'Play';
  }

  function startPlay() {
    if (step === STEPS.length - 1) goTo(0, false);
    playing = true;
    playBtn?.setAttribute('aria-pressed', 'true');
    if (playBtn) playBtn.textContent = 'Pause';
    render(true);
    window.clearInterval(playTimer);
    playTimer = window.setInterval(() => {
      if (step >= STEPS.length - 1) {
        stopPlay();
        return;
      }
      goTo(step + 1, true);
      if (step === STEPS.length - 1) {
        // let the final packet land, then stop next tick
        window.setTimeout(() => { if (playing && step === STEPS.length - 1) stopPlay(); }, 2800);
      }
    }, reduced ? 3200 : 3000);
  }

  prevBtn?.addEventListener('click', () => { stopPlay(); goTo(step - 1); });
  nextBtn?.addEventListener('click', () => { stopPlay(); goTo(step + 1); });
  playBtn?.addEventListener('click', () => (playing ? stopPlay() : startPlay()));
  scrub?.addEventListener('input', () => { stopPlay(); goTo(Number(scrub.value), false); });
  scrub?.addEventListener('change', () => goTo(Number(scrub.value)));
  stepBtnEls.forEach((btn, i) => {
    btn.addEventListener('click', () => { stopPlay(); goTo(i); });
  });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { stopPlay(); goTo(step + 1); }
    else if (e.key === 'ArrowLeft') { stopPlay(); goTo(step - 1); }
  });

  render(false);
}
