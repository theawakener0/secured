/**
 * Hero lock — one cloud of particles that gathers into a padlock, holds
 * for a moment, then scatters again. Canvas 2D with a manual 3D
 * projection; no dependencies. Drag to turn it, hover to pull particles
 * toward the pointer, click to gather or scatter. Honours
 * prefers-reduced-motion (one resolved frame, no animation).
 */

const IVORY = 0;
const SILVER = 1;
const SIGNAL = 2;
const CRIMSON = 3;
const RED_FROM = SIGNAL;

const COLORS = ['#eae5dc', '#9a9aa4', '#d33a50', '#851b32'];
const BASE_ALPHA = [0.58, 0.42, 0.84, 0.62];

const BG = '#08090b';
const TRAIL = 'rgba(8, 9, 11, 0.52)';

// Padlock geometry in model space (roughly y -0.88 … 0.82).
const BODY = { cx: 0, cy: -0.32, cz: 0, hx: 0.66, hy: 0.56, hz: 0.34 };
const SHACKLE = { cy: 0.28, R: 0.46, r: 0.075, legBottom: 0.14 };

// Keyhole on the front face (z = BODY.hz).
const KEY = { cy: -0.3, r: 0.115, bottom: -0.62, topHalf: 0.055, botHalf: 0.115 };

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

interface Particle {
  rx: number; ry: number; rz: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  cAngle: number; cRadius: number; cY: number; cSpeed: number; bob: number;
  color: number;
  size: number;
  k: number;
  phase: number;
}

interface Pair { a: number; b: number; }

function inKeyhole(x: number, y: number) {
  const dx = x;
  const dy = y - KEY.cy;
  if (dx * dx + dy * dy <= KEY.r * KEY.r) return true;
  if (y <= KEY.cy && y >= KEY.bottom) {
    const t = (KEY.cy - y) / (KEY.cy - KEY.bottom);
    const hw = KEY.topHalf + (KEY.botHalf - KEY.topHalf) * t;
    if (Math.abs(x) <= hw) return true;
  }
  return false;
}

function sampleBodyPoint(): [number, number, number] {
  for (let tries = 0; tries < 24; tries++) {
    let x: number;
    let y: number;
    let z: number;
    const face = Math.random();
    if (face < 0.47) {
      // front / back (largest faces)
      z = (Math.random() < 0.5 ? -1 : 1) * BODY.hz;
      x = (Math.random() * 2 - 1) * BODY.hx;
      y = BODY.cy + (Math.random() * 2 - 1) * BODY.hy;
    } else if (face < 0.76) {
      // top / bottom
      y = BODY.cy + (Math.random() < 0.5 ? -1 : 1) * BODY.hy;
      x = (Math.random() * 2 - 1) * BODY.hx;
      z = (Math.random() * 2 - 1) * BODY.hz;
    } else {
      // left / right
      x = (Math.random() < 0.5 ? -1 : 1) * BODY.hx;
      y = BODY.cy + (Math.random() * 2 - 1) * BODY.hy;
      z = (Math.random() * 2 - 1) * BODY.hz;
    }
    if (z > 0.2 && inKeyhole(x, y)) continue;
    return [x, y, z];
  }
  return [0, BODY.cy, -BODY.hz];
}

function sampleShacklePoint(): [number, number, number] {
  if (Math.random() < 0.88) {
    // half torus arc
    const th = Math.random() * Math.PI;
    const ph = Math.random() * Math.PI * 2;
    const rr = SHACKLE.r * (0.72 + Math.random() * 0.28);
    const rad = SHACKLE.R + rr * Math.cos(ph);
    return [rad * Math.cos(th), SHACKLE.cy + rad * Math.sin(th), rr * Math.sin(ph)];
  }
  // straight legs down into the body
  const side = Math.random() < 0.5 ? -1 : 1;
  const ph = Math.random() * Math.PI * 2;
  const rr = SHACKLE.r * (0.72 + Math.random() * 0.28);
  const y = SHACKLE.legBottom + Math.random() * (SHACKLE.cy - SHACKLE.legBottom);
  return [side * SHACKLE.R + rr * Math.cos(ph), y, rr * Math.sin(ph)];
}

function sampleKeyholePoint(): [number, number, number] {
  const z = BODY.hz + 0.012 + Math.random() * 0.012;
  if (Math.random() < 0.6) {
    const a = Math.random() * Math.PI * 2;
    const r = KEY.r * Math.sqrt(Math.random());
    return [r * Math.cos(a), KEY.cy + r * Math.sin(a), z];
  }
  const t = Math.random();
  const y = KEY.cy - t * (KEY.cy - KEY.bottom);
  const hw = KEY.topHalf + (KEY.botHalf - KEY.topHalf) * t;
  return [(Math.random() * 2 - 1) * hw, y, z];
}

function cloudParams() {
  const u = Math.random() * 2 - 1;
  const phi = Math.random() * Math.PI * 2;
  const sr = Math.sqrt(1 - u * u);
  const radius = 0.4 + Math.random() * 0.55;
  const dx = sr * Math.cos(phi);
  const dz = sr * Math.sin(phi) * 0.85;
  return {
    cAngle: Math.atan2(dz, dx),
    cRadius: Math.hypot(dx, dz) * radius,
    cY: u * radius * 0.95 + 0.02,
    cSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.05 + Math.random() * 0.14),
    bob: Math.random() * Math.PI * 2,
  };
}

function makeSprite(hex: string): HTMLCanvasElement {
  const size = 48;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, hex);
    grad.addColorStop(0.24, hex + 'd8');
    grad.addColorStop(0.52, hex + '24');
    grad.addColorStop(1, hex + '00');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return c;
}

export class HeroLock {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private pairs: Pair[] = [];
  private sprites: HTMLCanvasElement[] = [];
  private reduced: boolean;

  private w = 0;
  private h = 0;
  private px = new Float32Array(0);
  private py = new Float32Array(0);
  private pd = new Float32Array(0);
  private ps = new Float32Array(0);
  private glow = new Float32Array(0);

  private raf = 0;
  private running = false;
  private lastTs = 0;
  private t = 0;
  private inView = true;

  // Cloud ↔ lock state
  private p = 0;
  private target = 0;
  private mode: 'cloud' | 'lock' = 'cloud';
  private cloudElapsed = 3.0;
  private holdElapsed = 0;

  // View
  private yaw = 0.5;
  private pitch = -0.12;
  private yawVel = 0;
  private pitchVel = 0;
  private hoverX = 0;
  private hoverY = 0;
  private curHoverX = 0;
  private curHoverY = 0;

  // Pointer
  private ptr = { x: 0, y: 0, over: false };
  private down = false;
  private dragging = false;
  private dragDist = 0;
  private lastPX = 0;
  private lastPY = 0;

  private resizeObs: ResizeObserver;
  private io: IntersectionObserver | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    this.ctx = ctx;
    this.reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.sprites = COLORS.map((hex) => makeSprite(hex));

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(canvas.parentElement ?? canvas);
    this.resize();

    if (this.reduced) {
      this.drawStatic();
      return;
    }

    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);
    canvas.addEventListener('pointerleave', this.onPointerLeave);

    this.io = new IntersectionObserver(
      (entries) => {
        this.inView = entries[0]?.isIntersecting ?? true;
        if (this.inView) this.start();
        else this.stop();
      },
      { threshold: 0.02 }
    );
    this.io.observe(canvas);
    this.start();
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
    this.build();
    if (this.reduced) this.drawStatic();
  }

  private build() {
    const area = this.w * this.h;
    let count = Math.round(2400 * Math.min(1, area / 300000));
    count = clamp(count, 1000, 2400);
    if (this.w < 640) count = Math.min(count, 1300);

    const nKey = Math.max(80, Math.round(count * 0.12));
    const nShackle = Math.max(110, Math.round(count * 0.28));
    const nBody = Math.max(200, count - nKey - nShackle);

    const particles: Particle[] = [];
    const mk = (rx: number, ry: number, rz: number, color: number, size: number): Particle => {
      const c = cloudParams();
      return {
        rx, ry, rz,
        x: Math.cos(c.cAngle) * c.cRadius,
        y: c.cY + Math.sin(c.bob) * 0.05,
        z: Math.sin(c.cAngle) * c.cRadius,
        vx: 0, vy: 0, vz: 0,
        ...c,
        color,
        size,
        k: 24 * (0.78 + Math.random() * 0.42),
        phase: Math.random() * Math.PI * 2,
      };
    };

    for (let i = 0; i < nBody; i++) {
      const [x, y, z] = sampleBodyPoint();
      const color = Math.random() < 0.16
        ? (Math.random() < 0.7 ? SIGNAL : CRIMSON)
        : (Math.random() < 0.55 ? IVORY : SILVER);
      particles.push(mk(x, y, z, color, 0.48 + Math.random() * 0.45));
    }
    for (let i = 0; i < nShackle; i++) {
      const [x, y, z] = sampleShacklePoint();
      const color = Math.random() < 0.08
        ? SIGNAL
        : (Math.random() < 0.6 ? IVORY : SILVER);
      particles.push(mk(x, y, z, color, 0.4 + Math.random() * 0.38));
    }
    for (let i = 0; i < nKey; i++) {
      const [x, y, z] = sampleKeyholePoint();
      const color = Math.random() < 0.72 ? SIGNAL : CRIMSON;
      particles.push(mk(x, y, z, color, 0.6 + Math.random() * 0.45));
    }

    this.particles = particles;
    this.pairs = this.buildPairs(particles, Math.round(count * 0.42));
    this.px = new Float32Array(particles.length);
    this.py = new Float32Array(particles.length);
    this.pd = new Float32Array(particles.length);
    this.ps = new Float32Array(particles.length);
    this.glow = new Float32Array(particles.length);
  }

  /** Link nearby particles at their lock positions so lines tighten as it gathers. */
  private buildPairs(particles: Particle[], maxPairs: number): Pair[] {
    const cell = 0.17;
    const grid = new Map<string, number[]>();
    const key = (ix: number, iy: number, iz: number) => `${ix},${iy},${iz}`;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const k = key(Math.floor(p.rx / cell), Math.floor(p.ry / cell), Math.floor(p.rz / cell));
      let bucket = grid.get(k);
      if (!bucket) {
        bucket = [];
        grid.set(k, bucket);
      }
      bucket.push(i);
    }
    const pairs: Pair[] = [];
    const maxD2 = cell * cell;
    outer: for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      const ix = Math.floor(a.rx / cell);
      const iy = Math.floor(a.ry / cell);
      const iz = Math.floor(a.rz / cell);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dz = -1; dz <= 1; dz++) {
            const bucket = grid.get(key(ix + dx, iy + dy, iz + dz));
            if (!bucket) continue;
            for (const j of bucket) {
              if (j <= i) continue;
              const b = particles[j];
              const ddx = a.rx - b.rx;
              const ddy = a.ry - b.ry;
              const ddz = a.rz - b.rz;
              if (ddx * ddx + ddy * ddy + ddz * ddz < maxD2) {
                pairs.push({ a: i, b: j });
                if (pairs.length >= maxPairs) break outer;
              }
            }
          }
        }
      }
    }
    return pairs;
  }

  private startGather() {
    this.target = 1;
    this.mode = 'lock';
    this.holdElapsed = 0;
  }

  private startScatter() {
    this.target = 0;
    this.mode = 'cloud';
    this.cloudElapsed = 0;
    // Expansion impulse: the cloud bursts outward, then springs pull it back.
    for (const p of this.particles) {
      const d = Math.hypot(p.x, p.y, p.z) || 1;
      const imp = 1.6 + Math.random() * 1.2;
      p.vx += (p.x / d) * imp;
      p.vy += (p.y / d) * imp;
      p.vz += (p.z / d) * imp;
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    this.down = true;
    this.dragging = true;
    this.dragDist = 0;
    this.lastPX = e.clientX;
    this.lastPY = e.clientY;
    this.yawVel = 0;
    this.pitchVel = 0;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* pointer capture unavailable */
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.ptr.x = e.clientX - rect.left;
    this.ptr.y = e.clientY - rect.top;
    this.ptr.over = true;
    if (this.down) {
      const dx = e.clientX - this.lastPX;
      const dy = e.clientY - this.lastPY;
      this.lastPX = e.clientX;
      this.lastPY = e.clientY;
      this.dragDist += Math.abs(dx) + Math.abs(dy);
      this.yaw += dx * 0.0085;
      this.pitch = clamp(this.pitch + dy * 0.0055, -0.85, 0.85);
      this.yawVel = clamp(dx * 0.22, -3, 3);
      this.pitchVel = clamp(dy * 0.16, -2, 2);
    } else {
      this.hoverX = clamp((this.ptr.x - rect.width / 2) / (rect.width / 2), -1, 1);
      this.hoverY = clamp((this.ptr.y - rect.height / 2) / (rect.height / 2), -1, 1);
    }
  };

  private endDrag(e: PointerEvent) {
    const wasDown = this.down;
    const wasDragging = this.dragging;
    this.down = false;
    this.dragging = false;
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (wasDown && wasDragging && this.dragDist < 7) {
      // a click, not a drag — toggle gather / scatter
      this.yawVel = 0;
      this.pitchVel = 0;
      if (this.target === 1) this.startScatter();
      else this.startGather();
    }
  }

  private onPointerUp = (e: PointerEvent) => {
    this.endDrag(e);
  };

  private onPointerCancel = (e: PointerEvent) => {
    this.down = false;
    this.dragging = false;
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  private onPointerLeave = () => {
    if (this.down) return;
    this.ptr.over = false;
    this.hoverX = 0;
    this.hoverY = 0;
  };

  start() {
    if (this.running || this.reduced) return;
    this.running = true;
    this.lastTs = 0;
    const loop = (ts: number) => {
      if (!this.running) return;
      const dt = this.lastTs ? Math.min((ts - this.lastTs) / 1000, 1 / 30) : 1 / 60;
      this.lastTs = ts;
      this.step(dt);
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private step(dt: number) {
    this.t += dt;

    // Gather → hold → scatter cycle (click can override at any time).
    if (this.mode === 'cloud') {
      this.cloudElapsed += dt;
      if (this.cloudElapsed > 4.8) this.startGather();
    } else {
      if (this.p >= 1) this.holdElapsed += dt;
      if (this.holdElapsed > 3.0) this.startScatter();
    }
    const dur = 1.45;
    if (this.p < this.target) this.p = Math.min(this.target, this.p + dt / dur);
    else if (this.p > this.target) this.p = Math.max(this.target, this.p - dt / dur);
    const g = this.p * this.p * (3 - 2 * this.p);

    // Rotation: gentle sway around the front so the keyhole stays visible,
    // plus drag inertia; after a drag it eases back to the sway.
    if (!this.dragging) {
      const autoYaw = 0.3 + Math.sin(this.t * 0.32) * 0.35;
      this.yaw += (autoYaw - this.yaw) * Math.min(1, dt * 1.6) + this.yawVel * dt;
      this.yawVel *= Math.exp(-3.0 * dt);
      this.pitch += this.pitchVel * dt;
      this.pitch += (-0.12 - this.pitch) * Math.min(1, dt * 1.2);
      this.pitchVel *= Math.exp(-3.5 * dt);
      this.pitch = clamp(this.pitch, -0.85, 0.85);
    }
    const hTx = this.ptr.over && !this.dragging ? this.hoverX : 0;
    const hTy = this.ptr.over && !this.dragging ? this.hoverY : 0;
    const bind = Math.min(1, dt * 4.5);
    this.curHoverX += (hTx - this.curHoverX) * bind;
    this.curHoverY += (hTy - this.curHoverY) * bind;

    const yawT = this.yaw + this.curHoverX * 0.38;
    const pitchT = clamp(this.pitch + this.curHoverY * 0.26, -1.05, 1.05);

    // Pointer gravity well, mapped into model space on the plane z = 0.
    let attract = false;
    let wx = 0;
    let wy = 0;
    let wz = 0;
    if (this.ptr.over && !this.dragging) {
      const scale = Math.min(this.w, this.h) * 0.5;
      const x1 = (this.ptr.x - this.w / 2) / scale;
      const y2 = -(this.ptr.y - this.h / 2) / scale;
      const cp = Math.cos(pitchT);
      const sp = Math.sin(pitchT);
      const y0 = y2 * cp;
      const z1 = -y2 * sp;
      const cyw = Math.cos(yawT);
      const syw = Math.sin(yawT);
      wx = x1 * cyw - z1 * syw;
      wy = y0;
      wz = x1 * syw + z1 * cyw;
      attract = true;
    }

    const pullR = 0.55;
    const glow = this.glow;
    glow.fill(0);
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const k = p.k;
      const damp = 2 * Math.sqrt(k) * 0.82;

      const ca = p.cAngle + this.t * p.cSpeed;
      const cxp = Math.cos(ca) * p.cRadius;
      const czp = Math.sin(ca) * p.cRadius;
      const cyp = p.cY + Math.sin(this.t * 0.8 + p.bob) * 0.05;

      const tx = cxp + (p.rx - cxp) * g;
      const ty = cyp + (p.ry - cyp) * g;
      const tz = czp + (p.rz - czp) * g;

      let ax = (tx - p.x) * k - p.vx * damp;
      let ay = (ty - p.y) * k - p.vy * damp;
      let az = (tz - p.z) * k - p.vz * damp;

      const cloudW = 1 - g;
      if (cloudW > 0.01) {
        ax += Math.sin(this.t * 0.9 + p.phase) * 1.8 * cloudW;
        ay += Math.sin(this.t * 1.1 + p.phase * 1.7) * 1.8 * cloudW;
        az += Math.cos(this.t * 0.75 + p.phase * 2.3) * 1.8 * cloudW;
      }

      if (attract) {
        const ddx = wx - p.x;
        const ddy = wy - p.y;
        const ddz = wz - p.z;
        const d2 = ddx * ddx + ddy * ddy + ddz * ddz;
        if (d2 < pullR * pullR) {
          const d = Math.sqrt(d2) + 0.02;
          const f = 1 - d / pullR;
          const aPull = f * f * 10;
          p.vx += (ddx / d) * aPull * dt;
          p.vy += (ddy / d) * aPull * dt;
          p.vz += (ddz / d) * aPull * dt;
          glow[i] = f;
        }
      }

      p.vx += ax * dt;
      p.vy += ay * dt;
      p.vz += az * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    }
  }

  private draw(staticFrame = false) {
    const { ctx, w, h } = this;

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = staticFrame ? BG : TRAIL;
    ctx.fillRect(0, 0, w, h);

    const g = this.reduced ? 1 : (() => {
      const p = this.p;
      return p * p * (3 - 2 * p);
    })();

    const scale = Math.min(w, h) * 0.37;
    const sizeScale = clamp(Math.min(w, h) / 560, 0.7, 1.25);
    const cx = w / 2;
    const cyS = h / 2;
    const yawT = this.yaw + this.curHoverX * 0.38;
    const pitchT = clamp(this.pitch + this.curHoverY * 0.26, -1.05, 1.05);
    const cY = Math.cos(yawT);
    const sY = Math.sin(yawT);
    const cP = Math.cos(pitchT);
    const sP = Math.sin(pitchT);
    const focal = 4.0;
    const n = this.particles.length;

    for (let i = 0; i < n; i++) {
      const p = this.particles[i];
      const x1 = p.x * cY + p.z * sY;
      const z1 = -p.x * sY + p.z * cY;
      const y2 = p.y * cP - z1 * sP;
      const z2 = p.y * sP + z1 * cP;
      const persp = focal / (focal - z2);
      this.px[i] = cx + x1 * scale * persp;
      this.py[i] = cyS - y2 * scale * persp;
      const d = (z2 + 1.35) / 2.7;
      this.pd[i] = d < 0 ? 0 : d > 1 ? 1 : d;
      this.ps[i] = (5.2 + p.size * 5.2) * persp * sizeScale;
    }

    ctx.globalCompositeOperation = 'lighter';

    // Constellation lines tighten as the cloud resolves into the lock.
    if (g > 0.03 && this.pairs.length) {
      ctx.lineWidth = 0.65;
      ctx.globalAlpha = (g - 0.03) * 0.22;
      for (let pass = 0; pass < 2; pass++) {
        const wantRed = pass === 1;
        ctx.beginPath();
        for (const pr of this.pairs) {
          if ((this.particles[pr.a].color >= RED_FROM) !== wantRed) continue;
          ctx.moveTo(this.px[pr.a], this.py[pr.a]);
          ctx.lineTo(this.px[pr.b], this.py[pr.b]);
        }
        ctx.strokeStyle = wantRed ? '#d33a50' : '#c9c4ba';
        ctx.stroke();
      }
    }

    const glow = this.glow;
    for (let i = 0; i < n; i++) {
      const p = this.particles[i];
      const a = Math.min(
        1,
        BASE_ALPHA[p.color] * (0.2 + 0.8 * this.pd[i]) * (0.72 + 0.28 * g) + glow[i] * 0.5
      );
      ctx.globalAlpha = a;
      const s = this.ps[i];
      ctx.drawImage(this.sprites[p.color], this.px[i] - s / 2, this.py[i] - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawStatic() {
    this.p = 1;
    this.target = 1;
    for (const p of this.particles) {
      p.x = p.rx;
      p.y = p.ry;
      p.z = p.rz;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
    }
    this.glow.fill(0);
    this.yaw = 0.55;
    this.pitch = -0.1;
    this.curHoverX = 0;
    this.curHoverY = 0;
    this.draw(true);
  }

  destroy() {
    this.stop();
    this.io?.disconnect();
    this.resizeObs.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
  }
}

export function initHeroLock(): HeroLock | null {
  const canvas = document.querySelector<HTMLCanvasElement>('#hero-lock');
  if (!canvas) return null;
  try {
    return new HeroLock(canvas);
  } catch {
    return null;
  }
}
