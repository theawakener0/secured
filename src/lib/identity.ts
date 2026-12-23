/**
 * Chapter 03 — separable certificate layers (server → intermediate → root).
 * A separation slider pulls the layers apart along a diagonal so the
 * signature links between them become visible. Example names and dates
 * are illustrative, and labelled as such in the copy.
 */
export function initIdentity() {
  const root = document.querySelector<HTMLElement>('#identity');
  if (!root) return;

  const slider = root.querySelector<HTMLInputElement>('#id-separation');
  const showBtns = root.querySelectorAll<HTMLButtonElement>('[data-id-show]');
  const layers = root.querySelectorAll<HTMLElement>('.cert-layer');
  const links = root.querySelectorAll<SVGPathElement>('.cert-link-path');

  let separation = 0.3;

  const OFFSETS: Record<string, [number, number]> = {
    server: [-38, 40],
    intermediate: [0, 0],
    root: [38, -40],
  };

  function apply() {
    layers.forEach((layer) => {
      const [dx, dy] = OFFSETS[layer.dataset.cert ?? ''] ?? [0, 0];
      layer.style.transform = `translate(${dx * separation}px, ${dy * separation}px)`;
    });
    links.forEach((path) => {
      path.style.opacity = String(0.25 + separation * 0.75);
      path.style.strokeDashoffset = String((1 - separation) * 60);
    });
    if (slider) slider.value = String(Math.round(separation * 100));
  }

  slider?.addEventListener('input', () => {
    separation = Number(slider.value) / 100;
    apply();
  });

  function setFocus(which: string) {
    showBtns.forEach((b) => {
      const active = b.dataset.idShow === which;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    layers.forEach((layer) => {
      const match = layer.dataset.cert === which || which === 'all';
      layer.classList.toggle('is-dimmed', !match);
      layer.classList.toggle('is-focused', !match ? false : which !== 'all');
    });
    if (which === 'server') separation = 0.12;
    else if (which === 'intermediate') separation = 0.45;
    else if (which === 'root') separation = 0.9;
    else if (which === 'all') separation = 0.3;
    apply();
  }

  showBtns.forEach((btn) => {
    btn.addEventListener('click', () => setFocus(btn.dataset.idShow ?? 'all'));
  });

  apply();
}
