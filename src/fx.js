// GLOWDEEP — board particle layer (sparkles, crystal shards, rings, bubbles). Purely visual.

export class BoardFx {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 0; this.h = 0; this.dpr = 1;
    this.parts = [];
    this.rings = [];
    this.running = false;
    this.raf = 0;
    this.last = 0;
    this.time = 0;
    this.mode = { reduceMotion: false, juice: 1 };
    this.obs = new ResizeObserver(() => this.resize());
    this.obs.observe(canvas.parentElement || canvas);
    this._tick = this._tick.bind(this);
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = r.width; this.h = r.height;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (!this.running) this.draw();
  }
  setMode(m) { this.mode = { ...this.mode, ...m }; }
  count(n) {
    const j = [0, 1, 1.7, 2.5][this.mode.juice] ?? 1;
    return Math.round(n * j * (this.mode.reduceMotion ? 0.2 : 1));
  }
  ensure() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this._tick);
  }
  _tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    for (const p of this.parts) {
      p.age += dt;
      p.vy += (p.grav || 0) * dt;
      p.vx *= 1 - (p.drag || 0) * dt;
      p.x += p.vx * dt + (p.wobble ? Math.sin(p.age * 3 + p.seed) * p.wobble * dt : 0);
      p.y += p.vy * dt;
      p.rot += (p.vr || 0) * dt;
    }
    this.parts = this.parts.filter((p) => p.age < p.life);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
    this.draw();
    if (!this.parts.length && !this.rings.length) { this.running = false; return; }
    this.raf = requestAnimationFrame(this._tick);
  }
  make(o) {
    return { x: 0, y: 0, vx: 0, vy: 0, grav: 0, drag: 0.8, age: 0, life: 1, size: 2, color: '#fff1cf', type: 'spark', rot: 0, vr: 0, seed: Math.random() * 9, ...o };
  }
  _px(fx, fy) { return [this.w * fx, this.h * fy]; }
  burst(fx, fy, colors = ['#fff1cf', '#ffd166', '#5fe3ff'], n = 14) {
    this.ensure();
    const [x, y] = this._px(fx, fy);
    for (let i = 0; i < this.count(n); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 170;
      this.parts.push(this.make({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.45 + Math.random() * 0.5,
        size: 1.8 + Math.random() * 2.4, color: colors[Math.floor(Math.random() * colors.length)],
        type: Math.random() < 0.5 ? 'spark' : 'star', grav: 140, drag: 1.8, vr: (Math.random() - 0.5) * 8,
      }));
    }
  }
  shards(fx, fy, colors = ['#bff3ff', '#5fe3ff', '#ffffff'], n = 12) {
    this.ensure();
    const [x, y] = this._px(fx, fy);
    for (let i = 0; i < this.count(n); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 200;
      this.parts.push(this.make({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, life: 0.5 + Math.random() * 0.45,
        size: 3 + Math.random() * 4, color: colors[Math.floor(Math.random() * colors.length)],
        type: 'shard', grav: 420, drag: 0.9, vr: (Math.random() - 0.5) * 14,
      }));
    }
  }
  ring(fx, fy, color = '#5fe3ff', size = 0.09) {
    this.ensure();
    const [x, y] = this._px(fx, fy);
    this.rings.push({ x, y, r: Math.min(this.w, this.h) * size * 0.3, r2: Math.min(this.w, this.h) * size, age: 0, life: 0.5, color });
  }
  dust(fx, fy, color = '#7fa8c4', n = 8) {
    this.ensure();
    const [x, y] = this._px(fx, fy);
    for (let i = 0; i < this.count(n); i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const sp = 30 + Math.random() * 90;
      this.parts.push(this.make({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4 + Math.random() * 0.4,
        size: 2 + Math.random() * 3, color, type: 'dust', grav: 60, drag: 2.2,
      }));
    }
  }
  clear() { this.parts = []; this.rings = []; }
  draw() {
    const { ctx, w, h } = this;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    for (const r of this.rings) {
      const k = r.age / r.life;
      const rad = r.r + (r.r2 - r.r) * (1 - (1 - k) * (1 - k));
      ctx.globalAlpha = Math.max(0, 1 - k) * 0.8;
      ctx.strokeStyle = r.color; ctx.lineWidth = 2.4 * (1 - k) + 0.6;
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, 6.3); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const p of this.parts) {
      const k = p.age / p.life;
      const alpha = Math.max(0, 1 - k * k);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.type === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - k * 0.4), 0, 6.3); ctx.fill();
        ctx.globalAlpha = alpha * 0.3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 2.6, 0, 6.3); ctx.fill();
      } else if (p.type === 'star') {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        const s = p.size * (1 - k * 0.5);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) { const rr = i % 2 ? s * 0.4 : s * 1.25; const a = (i / 8) * Math.PI * 2; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
      } else if (p.type === 'shard') {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        const s = p.size * (1 - k * 0.3);
        ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, s * 0.6); ctx.lineTo(-s * 0.6, s * 0.5); ctx.closePath(); ctx.fill();
      } else if (p.type === 'dust') {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + k), 0, 6.3); ctx.fill();
      }
      ctx.restore();
    }
  }
}
