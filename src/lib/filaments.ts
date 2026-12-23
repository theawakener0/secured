/**
 * Shared filament field — one set of filaments reshaping across chapters.
 * Canvas 2D, slow and weighted. Pointer deforms, click sends a pulse.
 * Honours prefers-reduced-motion (single static frame, still pointer-reactive
 * on move) and pauses when off-canvas.
 */

export interface FilamentOptions {
  /** number of filaments, scaled by height */
  density?: number;
  speed?: number;
  amplitude?: number;
  /** fraction of filaments drawn in signal red (crimson behaves like light) */
  crimsonRatio?: number;
  /** overall turbulence */
  turbulence?: number;
  flow?: number; // horizontal drift of the wave pattern (-1..1)
  lineAlpha?: number;
}

interface Filament {
  baseY: number; // 0..1 across height
  phase: number;
  freq: number;
  amp: number;
  crimson: boolean;
  width: number;
}

const IVORY = '234,229,220';
const SILVER = '133,133,141';
const SIGNAL = '211,58,80';
const CRIMSON_DEEP = '133,27,50';

export class FilamentField {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;
  private filaments: Filament[] = [];
  private raf = 0;
  private running = false;
  private inView = true;
  private t = Math.random() * 1000;
  private lastTs = 0;
  private pointer = { x: -9999, y: -9999, active: false };
  private pulse = { x: 0, start: -Infinity };
  private w = 0;
  private h = 0;
  private opts: Required<FilamentOptions>;
  private reduced: boolean;
  private resizeObs: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, opts: FilamentOptions = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    this.ctx = ctx;
    this.opts = {
      density: 26,
      speed: 0.07,
      amplitude: 1,
      crimsonRatio: 0.16,
      turbulence: 1,
      flow: 1,
      lineAlpha: 0.75,
      ...opts,
    };
    this.reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(canvas.parentElement ?? canvas);
    this.resize();

    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerleave', this.onPointerLeave);

    const io = new IntersectionObserver(
      (entries) => {
        this.inView = entries[0]?.isIntersecting ?? true;
        if (this.inView && !this.reduced) this.start();
        else if (!this.inView) this.stop();
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    if (this.reduced) {
      this.drawStatic();
    } else {
      this.start();
    }
  }

  setOptions(opts: Partial<FilamentOptions>) {
    Object.assign(this.opts, opts);
    this.buildFilaments();
    if (this.reduced) this.drawStatic();
  }

  private buildFilaments() {
    const n = Math.round(this.opts.density);
    this.filaments = [];
    for (let i = 0; i < n; i++) {
      const baseY = n === 1 ? 0.5 : i / (n - 1);
      const centreBoost = 1 - Math.abs(baseY - 0.5) * 1.2;
      this.filaments.push({
        baseY,
        phase: Math.random() * Math.PI * 2,
        freq: 0.0022 + Math.random() * 0.0028,
        amp: (14 + Math.random() * 30) * this.opts.amplitude * (0.55 + centreBoost * 0.7),
        crimson: Math.random() < this.opts.crimsonRatio,
        width: 0.7 + Math.random() * 0.9,
      });
    }
  }

  private resize() {
    const parent = this.canvas.parentElement;
    const rect = (parent ?? this.canvas).getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.buildFilaments();
    if (this.reduced) this.drawStatic();
  }

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = e.clientX - rect.left;
    this.pointer.y = e.clientY - rect.top;
    this.pointer.active = true;
    if (this.reduced) this.drawFrame(this.t);
  };

  private onPointerDown = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.pulse.x = e.clientX - rect.left;
    this.pulse.start = performance.now();
    if (this.reduced) this.drawFrame(this.t);
  };

  private onPointerLeave = () => {
    this.pointer.active = false;
    this.pointer.x = -9999;
    this.pointer.y = -9999;
    if (this.reduced) this.drawFrame(this.t);
  };

  start() {
    if (this.running || this.reduced) return;
    this.running = true;
    this.lastTs = 0;
    const loop = (ts: number) => {
      if (!this.running) return;
      const dt = this.lastTs ? Math.min(ts - this.lastTs, 64) : 16;
      this.lastTs = ts;
      this.t += (dt / 1000) * this.opts.speed * 10;
      this.drawFrame(this.t, ts);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  drawStatic() {
    this.drawFrame(this.t, performance.now());
  }

  private drawFrame(t: number, now = performance.now()) {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    const step = Math.max(6, w / 140);
    const pulseAge = (now - this.pulse.start) / 1000; // seconds
    const pulseActive = pulseAge < 2.4 && pulseAge >= 0;

    for (const f of this.filaments) {
      const baseY = f.baseY * h;
      const turb = this.opts.turbulence;
      ctx.beginPath();
      for (let x = 0; x <= w; x += step) {
        const wave =
          Math.sin(x * f.freq + t * (0.55 + f.baseY) + f.phase) * f.amp * turb +
          Math.sin(x * f.freq * 2.3 - t * 0.8 + f.phase * 1.7) * f.amp * 0.35 * turb;

        // pointer deformation: gaussian pull around the pointer
        let deform = 0;
        if (this.pointer.active) {
          const dx = x - this.pointer.x;
          const dy = baseY + wave - this.pointer.y;
          const dist = Math.hypot(dx, dy * 1.6);
          const influence = Math.exp(-(dist * dist) / (2 * 150 * 150));
          deform = influence * (this.pointer.y - (baseY + wave)) * 0.55;
        }

        // click pulse: a travelling swell from the click point
        let pulseDeform = 0;
        if (pulseActive) {
          const dx = x - this.pulse.x;
          const front = pulseAge * 420;
          const d = Math.abs(dx) - front;
          const env = Math.exp(-(d * d) / (2 * 90 * 90)) * Math.max(0, pulseAge < 0.15 ? pulseAge / 0.15 : 1 - (pulseAge - 0.15) / 2.25);
          pulseDeform = env * 34 * Math.sin(baseY * 0.05 + f.phase);
        }

        const y = baseY + wave + deform * turb + pulseDeform;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      let stroke: string;
      let alpha = this.opts.lineAlpha;
      if (f.crimson) {
        stroke = `rgba(${pulseActive ? SIGNAL : CRIMSON_DEEP},${0.85 * alpha})`;
        if (pulseActive) stroke = `rgba(${SIGNAL},${0.95 * alpha})`;
      } else {
        stroke = `rgba(${f.baseY > 0.5 ? SILVER : IVORY},${(0.16 + (1 - Math.abs(f.baseY - 0.5) * 2) * 0.4) * alpha})`;
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = f.width;
      ctx.stroke();
    }
  }

  destroy() {
    this.stop();
    this.resizeObs.disconnect();
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
  }
}

/** Convenience: instantiate every [data-filaments] canvas on the page. */
export function initFilamentFields(): Map<HTMLCanvasElement, FilamentField> {
  const fields = new Map<HTMLCanvasElement, FilamentField>();
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-filaments]').forEach((canvas) => {
    const opts: FilamentOptions = {};
    const attr = (name: string) => canvas.dataset[name];
    if (attr('density')) opts.density = Number(attr('density'));
    if (attr('speed')) opts.speed = Number(attr('speed'));
    if (attr('amplitude')) opts.amplitude = Number(attr('amplitude'));
    if (attr('crimsonRatio')) opts.crimsonRatio = Number(attr('crimsonRatio'));
    if (attr('turbulence')) opts.turbulence = Number(attr('turbulence'));
    if (attr('lineAlpha')) opts.lineAlpha = Number(attr('lineAlpha'));
    try {
      fields.set(canvas, new FilamentField(canvas, opts));
    } catch {
      /* canvas unavailable — SVG poster behind it remains visible */
    }
  });
  return fields;
}

export const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
