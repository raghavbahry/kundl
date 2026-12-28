/** The heat map. Dates run across, India clock time runs down. Edges are drawn to the exact minute, never rounded to the hour.
 *  A native scroller sits on top of the canvas, so dragging feels like every other list on the phone. */
import { DAY, IST, ymd, dayOf } from './core.js';
import { clock, longDate, shortDate, MON, WK } from './time.js';
import { inkOn } from './colour.js';
const FONT = "'Anek Latin',system-ui,sans-serif", AXIS = 46, HEAD = 40, LANE = 20, WALL = 1e9;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), still = matchMedia('(prefers-reduced-motion:reduce)');
export const ZOOMS = [5, 10, 30, 90, 365, WALL];
export const fmt = v => String(Math.round(v * 10) / 10);

export class MatchMap {
  /** @param {HTMLElement} root @param {{onMove:Function,onZoom:Function,label:(day:number,min:number)=>string}} hooks */
  constructor(root, hooks) {
    this.root = root; this.hooks = hooks; this.cv = root.querySelector('canvas'); this.pan = root.querySelector('.pan'); this.hand = root.querySelector('.hand'); this.tip = root.querySelector('.tip');
    this.c = 0; this.m = 720; this.days = 30; this.aim = null; this.only = null; this.err = 0; this.ready = false; this.moved = false;
    this.bind(); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(root);
  }
  /** @param {{tl:import('./core.js').Timeline, first:number, last:number, value:(seg:number)=>number, trait:(seg:number)=>string, colour:(v:number)=>string, best:number, star:boolean, you:{day:number,min:number,name:string}|null, theme:Record<string,string>}} d */
  set(d) {
    const jump = !this.d || this.d.first !== d.first || this.d.last !== d.last; this.d = d; this.N = d.last - d.first + 1; const { tl } = d, u0 = d.first * DAY - IST, u1 = u0 + this.N * DAY;
    /* runs that share a value (seen from afar) and runs that share a value and a trait (seen close up) */
    const far = [], near = []; for (let i = tl.find(u0); i < tl.n && tl.t[i] < u1; i++) { const s = tl.seg(i), v = d.value(s), n = d.trait(s), a = (Math.max(tl.t[i], u0) - u0), f = far.at(-1), g = near.at(-1); if (!f || f.v !== v) far.push({ a, v, n }); if (!g || g.v !== v || g.n !== n) near.push({ a, v, n }); }
    const end = { a: this.N * DAY, v: 0, n: '' }; far.push(end); near.push(end); this.far = far; this.near = near;
    this.avg = new Float32Array(this.N); this.top = new Float32Array(this.N); let i = 0; for (let k = 0; k < this.N; k++) { const a = k * DAY, b = a + DAY; while (far[i + 1].a <= a) i++; let s = 0, m = -1; for (let j = i; j < far.length - 1 && far[j].a < b; j++) { s += far[j].v * (Math.min(b, far[j + 1].a) - Math.max(a, far[j].a)); m = Math.max(m, far[j].v); } this.avg[k] = s / DAY; this.top[k] = m; }
    this.wall = null; if (jump) this.c = clamp(this.c, 0, this.N - 1); if (this.ready) this.zoom(this.days); else this.size();
  }
  get day() { return this.d.first + clamp(Math.floor(this.c), 0, this.N - 1); }
  get target() { return this.d.first + clamp(Math.floor(this.aim ?? this.c), 0, this.N - 1); }
  get isWall() { return this.days === WALL; }
  size() {
    const r = this.root.getBoundingClientRect(); if (r.width < 80 || r.height < 80 || !this.d) return; this.Q = Math.min(3, devicePixelRatio || 1); this.W = r.width; this.H = r.height; this.cv.width = Math.round(r.width * this.Q); this.cv.height = Math.round(r.height * this.Q);
    this.x = this.cv.getContext('2d'); this.x.setTransform(this.Q, 0, 0, this.Q, 0, 0); this.PW = this.W - AXIS; this.PH = this.H - HEAD - LANE; this.wall = null; this.ready = true; this.zoom(this.days);
  }
  /** Show about n days, keeping the crosshair where it is. */
  zoom(n) {
    this.days = n >= 500 ? WALL : clamp(n, 4, 400); if (!this.ready) return; this.dw = this.PW / (this.isWall ? 30 : this.days); this.root.classList.toggle('wall', this.isWall);
    const c = this.aim ?? this.c; this.pan.firstElementChild.style.width = `${this.N * this.dw + this.PW}px`; this.aim = c; this.c = c; this.pan.scrollLeft = c * this.dw; this.hooks.onZoom(this.days); this.tick();
  }
  step(k) { const i = ZOOMS.findIndex(z => z >= this.days * .97), at = i < 0 ? ZOOMS.length - 1 : i; this.zoom(ZOOMS[clamp(k > 0 ? (ZOOMS[at] > this.days * 1.03 ? at : at + 1) : at - 1, 0, ZOOMS.length - 1)]); }
  /** Move the crosshair to a day (integer) and, if given, a minute. */
  go(day, min, smooth = true) {
    if (min !== undefined) this.m = clamp(Math.floor(min), 0, 1439); const c = clamp(day - this.d.first, 0, this.N - 1) + .5, x = c * this.dw; this.aim = c;
    if (!this.ready || this.isWall || !smooth || still.matches || Math.abs(x - this.pan.scrollLeft) > this.PW * 2.5) { this.c = c; this.pan.scrollLeft = x; } else this.pan.scrollTo({ left: x, behavior: 'smooth' }); this.tick();
  }
  tick() { if (this.dirty) return; this.dirty = true; requestAnimationFrame(() => { this.dirty = false; if (this.ready && this.d) { this.draw(); this.hooks.onMove(); } }); }
  /** Does this day hold any score inside the filter? */
  any(k) { if (!this.only) return true; let lo = 0, hi = this.far.length - 1; const A = k * DAY; while (hi - lo > 1) { const m = (lo + hi) >> 1; this.far[m].a <= A ? lo = m : hi = m; } for (let j = lo; j < this.far.length - 1 && this.far[j].a < A + DAY; j++) if (this.keeps(this.far[j].v)) return true; return false; }
  type(w, s, narrow) { this.x.font = `${w} ${s}px ${narrow ? "'Anek Narrow'," : ''}${FONT}`; }
  px(v) { return Math.round(v * this.Q) / this.Q; }
  xOf(k) { return AXIS + this.PW / 2 + (k - this.c) * this.dw; }
  yOf(s) { return HEAD + s / DAY * this.PH; }
  /** Is this score inside the filter? No filter keeps everything. */
  keeps(v) { return !this.only || v >= this.only[0] && v <= this.only[1]; }
  fill(v) { return this.keeps(v) ? this.d.colour(v) : this.d.theme.dim; }
  draw() {
    const { x, W, H, PW, PH, dw, Q, d } = this, T = d.theme; x.fillStyle = T.bg; x.fillRect(0, 0, W, H); if (this.isWall) { this.empty = false; return this.drawWall(); }
    const half = PW / 2 / dw, a0 = Math.max(0, Math.floor(this.c - half)), a1 = Math.min(this.N - 1, Math.floor(this.c + half)), gap = dw >= 9 ? 1 : 0, names = dw >= 74, runs = names ? this.near : this.far, nums = dw >= 22, cy = this.yOf(this.m * 60), known = this.err !== DAY, dots = []; this.empty = !!this.only;
    x.save(); x.beginPath(); x.rect(AXIS, 0, PW, H); x.clip(); x.textAlign = 'center'; x.textBaseline = 'middle';
    let i = 0, lo = 0, hi = runs.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; runs[m].a <= a0 * DAY ? lo = m : hi = m; } i = lo;
    for (let k = a0; k <= a1; k++) {
      const A = k * DAY, B = A + DAY, l = this.px(this.xOf(k)), w = Math.max(this.px(this.xOf(k + 1)) - gap - l, 1 / Q); while (runs[i + 1].a <= A) i++;
      for (let j = i; j < runs.length - 1 && runs[j].a < B; j++) {
        const s = Math.max(A, runs[j].a) - A, e = Math.min(B, runs[j + 1].a) - A, v = runs[j].v, y = this.px(this.yOf(s)), y2 = this.px(this.yOf(e)) - (gap && e < DAY ? 1 : 0), h = y2 - y; if (h <= 0) continue;
        const col = this.fill(v); x.fillStyle = col; x.fillRect(l, y, w, h); if (!this.keeps(v)) continue; this.empty = false;
        if (d.star && v === d.best && dw >= 9 && h > 7) { x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.strokeRect(l + 2, y + 2, w - 4, h - 4); }
        const mid = l + w / 2; if (!nums || h < 17 || mid < AXIS + 13 || mid > W - 13) continue;
        const place = (pad, lim) => { let m = y + h / 2; if (known && Math.abs(m - cy) < pad) m = cy - y > y2 - cy ? cy - pad : cy + pad; return m < y + lim || m > y2 - lim ? 0 : m; };
        let two = names, my = two ? place(27, 20) : 0; if (!my) { two = false; my = place(15, 8); } if (!my) continue; x.fillStyle = inkOn(col);
        this.type(d.star && v === d.best ? 800 : 600, dw >= 44 ? 16 : 13, dw < 44); x.fillText(fmt(v), mid, my + 1 - (two ? 9 : 0)); if (two) { this.type(500, 14, true); x.fillText(runs[j].n, mid, my + 11, w - 8); }
      }
      x.fillStyle = this.any(k) ? d.colour(this.avg[k]) : T.dim; x.fillRect(l, HEAD + PH + 5, w, LANE - 5); if (d.star && this.top[k] === d.best) dots.push(l + w / 2);
    }
    for (const m of dots) this.dot(m, HEAD + PH + 5 + (LANE - 5) / 2, 3.2, 1.5);
    this.dates(a0, a1, gap); for (const h of [6, 12, 18]) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(AXIS, this.px(this.yOf(h * 3600)), PW, 1 / Q); }
    this.cross(gap, cy, known); x.restore(); this.hours(cy, known); this.hand.hidden = !known; this.hand.style.top = `${cy}px`;
  }
  dot(cx, cy, r, w) { const x = this.x; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#111'; x.fill(); x.lineWidth = w; x.strokeStyle = '#fff'; x.stroke(); }
  dates(a0, a1, gap) {
    const { x, dw, PH, d } = this, T = d.theme, mw = 30.4 * dw, [y0, m0] = ymd(d.first + a0); let free = 0; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    for (let k = 0; ; k++) {
      const first = dayOf(y0, m0 + k, 1) - d.first; if (first > a1 + 1) break; const next = dayOf(y0, m0 + k + 1, 1) - d.first, m = (m0 - 1 + k) % 12, y = y0 + Math.floor((m0 - 1 + k) / 12), xl = this.xOf(Math.max(first, 0)), xr = this.xOf(Math.min(next, this.N));
      if (first > 0) { if (gap) { x.fillStyle = T.bg; x.fillRect(this.px(xl) - 1.5, HEAD - 6, 2, PH + 6 + LANE); } x.fillStyle = T.ink; x.fillRect(this.px(xl) - 1, 0, 1, HEAD - 4); }
      const t = mw >= 86 ? `${MON[m]} ${y}` : m === 0 ? `${y}` : mw >= 24 ? MON[m] : MON[m][0]; this.type(m === 0 || mw >= 86 ? 700 : 500, mw >= 86 ? 16 : 13, mw < 40); const tw = x.measureText(t).width, at = Math.max(xl + 5, AXIS + 4);
      if (at >= free && (at + tw < xr - 3 || m === 0 && at + tw < this.W)) { x.fillStyle = T.ink; x.fillText(t, at, 14); free = at + tw + 3; }
    }
    x.textAlign = 'center'; if (dw >= 5) for (let k = a0; k <= a1; k++) { const n = ymd(d.first + k)[2], cur = k === Math.floor(this.c); if (dw < 14 && (n % 5 || n > 28)) continue; this.type(cur ? 800 : 500, dw >= 30 ? 15 : 13, dw < 22); const t = dw >= 62 ? `${WK[(((d.first + k) + 4) % 7 + 7) % 7]} ${n}` : `${n}`, X = this.xOf(k) + dw / 2, h = x.measureText(t).width / 2; if (X - h < AXIS || X + h > this.W) continue; x.fillStyle = cur ? T.ink : T.soft; x.fillText(t, X, HEAD - 6); }
  }
  cross(gap, cy, known) {
    const { x, dw, PH, PW, d } = this, k = Math.floor(clamp(this.c, 0, this.N - 1)), l = this.px(this.xOf(k)), r = Math.max(this.px(this.xOf(k + 1)) - gap, l + 2), box = (c, w, o) => { x.strokeStyle = c; x.lineWidth = w; x.strokeRect(l - o, HEAD - o, r - l + 2 * o, PH + 2 * o); };
    if (dw >= 5) { box('#fff', 4, 1); box('#111', 2, 1); } else { x.fillStyle = '#fff'; x.fillRect(l - 2, HEAD, r - l + 4, PH); x.fillStyle = '#111'; x.fillRect(l - .5, HEAD, r - l + 1, PH); }
    if (d.you) { const q = d.you.day - d.first, X = this.xOf(q + .5), Y = this.yOf(d.you.min * 60); if (q !== k && X > AXIS && X < this.W) { this.type(700, 13, true); const t = d.you.name, w = x.measureText(t).width + 12; x.fillStyle = '#111'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.roundRect ? x.roundRect(X - w / 2, Y - 10, w, 20, 10) : x.rect(X - w / 2, Y - 10, w, 20); x.stroke(); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(t, X, Y + 1); } }
    if (!known) return; x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(AXIS, cy - 1.5, PW, 3); x.fillStyle = '#111'; x.fillRect(AXIS, cy - .5, PW, 1); const mx = this.err && dw >= 25 ? r - 6 : (l + r) / 2;
    if (!this.err) return this.dot((l + r) / 2, cy, 6, 2.5); const s = this.m * 60; for (const q of [-1, 0, 1]) { const a = Math.max(s - this.err - q * DAY, 0), b = Math.min(s + this.err - q * DAY, DAY); if (b <= a) continue; const X = mx + q * dw; x.fillStyle = '#fff'; x.fillRect(X - 4, this.yOf(a) - 1, 8, this.yOf(b) - this.yOf(a) + 2); x.fillStyle = '#111'; x.fillRect(X - 2.5, this.yOf(a), 5, this.yOf(b) - this.yOf(a)); }
  }
  hours(cy, known) {
    const { x, PH, d } = this, T = d.theme; x.textAlign = 'right'; x.textBaseline = 'middle'; for (let h = 0; h <= 24; h += PH > 420 ? 2 : PH > 170 ? 3 : 6) { const y = clamp(this.yOf(h * 3600), HEAD + 5, HEAD + PH - 5); if (known && Math.abs(y - cy) < 17) continue; this.type(h % 6 ? 400 : 600, 13, true); x.fillStyle = h % 6 ? T.soft : T.ink; x.fillText(h === 24 ? '12 am' : `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`, AXIS - 7, y); }
    this.type(500, 13, true); x.fillStyle = T.soft; x.fillText('Average', AXIS - 5, HEAD + PH + 5 + (LANE - 5) / 2 + 1);
  }
  /* ---- the whole range at once: one row per calendar year ---- */
  wallBox() { const y0 = ymd(this.d.first)[0], y1 = ymd(this.d.last)[0], n = y1 - y0 + 1, gap = this.H > 420 ? 5 : 3; return { y0, n, gap, L: AXIS - 6, T: 18, rh: (this.H - 20 - (n - 1) * gap) / n, w: this.W - AXIS + 6 }; }
  wallAt(k) { const b = this.wallBox(), [y] = ymd(this.d.first + k); return [b.L + (this.d.first + k - dayOf(y, 1, 1)) / 366 * b.w, b.T + (y - b.y0) * (b.rh + b.gap), b]; }
  drawWall() {
    const { x, Q, d } = this; if (!this.wall) {
      this.wall = document.createElement('canvas'); this.wall.width = this.cv.width; this.wall.height = this.cv.height; const w = this.wall.getContext('2d'), b = this.wallBox(), dw = b.w / 366; w.setTransform(Q, 0, 0, Q, 0, 0); w.fillStyle = d.theme.bg; w.fillRect(0, 0, this.W, this.H);
      for (const pass of this.only ? [0, 1] : [0]) for (let k = 0, i = 0; k < this.N; k++) { const [X, Y] = this.wallAt(k), l = this.px(X), r = Math.max(this.px(X + dw), l + 1 / Q), A = k * DAY; while (this.far[i + 1].a <= A) i++; for (let j = i; j < this.far.length - 1 && this.far[j].a < A + DAY; j++) { const s = Math.max(0, this.far[j].a - A), e = Math.min(DAY, this.far[j + 1].a - A), pick = this.only && this.keeps(this.far[j].v); if (pass && !pick) continue; w.fillStyle = this.fill(this.far[j].v); w.fillRect(l, Y + s / DAY * b.rh, pick ? Math.max(r - l, 2.5) : r - l, (e - s) / DAY * b.rh + .3); } }
      const keep = this.x; this.x = w; w.textBaseline = 'alphabetic'; w.textAlign = 'left'; this.type(500, 13, b.w < 600); w.fillStyle = d.theme.soft; for (let m = 0; m < 12; m++) w.fillText(b.w < 420 ? MON[m][0] : MON[m], b.L + (dayOf(2000, m + 1, 1) - dayOf(2000, 1, 1)) / 366 * b.w + 1, 12); w.textBaseline = 'middle'; for (let q = 0; q < b.n; q++) { this.type(600, 14, true); w.fillStyle = d.theme.ink; w.fillText(`${b.y0 + q}`, 0, b.T + q * (b.rh + b.gap) + b.rh / 2 + 1); } this.x = keep;
    }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.wall, 0, 0); x.restore(); const k = clamp(Math.floor(this.c), 0, this.N - 1), [X, Y, b] = this.wallAt(k), cx = X + b.w / 732; x.fillStyle = '#fff'; x.fillRect(cx - 2.5, Y - 2, 5, b.rh + 4); x.fillStyle = '#111'; x.fillRect(cx - 1, Y - 2, 2, b.rh + 4); this.dot(cx, Y + this.m / 1440 * b.rh, 5.5, 2.5); this.hand.hidden = true;
  }
  /** What lies under a pointer: [day index, minute] or null. */
  at(e) {
    const r = this.root.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; if (this.isWall) { const b = this.wallBox(), q = Math.floor((Y - b.T) / (b.rh + b.gap)); if (q < 0 || q >= b.n || X < b.L) return null; const k = dayOf(b.y0 + q, 1, 1) + Math.floor((X - b.L) / b.w * 366) - this.d.first, m = clamp((Y - b.T - q * (b.rh + b.gap)) / b.rh * 1440, 0, 1439); return k < 0 || k >= this.N ? null : [k, m, X, Y]; }
    const k = this.c + (X - AXIS - this.PW / 2) / this.dw, m = (Y - HEAD) / this.PH * 1440; return k < 0 || k >= this.N ? null : [Math.floor(k), m, X, Y];
  }
  /** Round a tapped minute to the nearest five, unless that would land on a different score. */
  snap(k, m) { const { tl, first, value } = this.d, r = Math.min(1435, Math.round(m / 5) * 5), v = q => value(tl.seg(tl.find((first + k) * DAY - IST + q * 60))); return v(r) === v(m) ? r : m; }
  bind() {
    const { pan, hand, tip } = this; let down = null, pinch = 0; const free = () => { this.aim = null; }, spread = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    pan.addEventListener('scroll', () => { if (!this.ready || this.isWall) return; if (this.aim !== null && Math.abs(pan.scrollLeft - this.aim * this.dw) < 1.5) this.c = this.aim; else this.c = clamp(pan.scrollLeft / this.dw, 0, this.N - .001); this.tick(); }, { passive: true });
    pan.addEventListener('pointerdown', e => { free(); this.c = clamp(this.c, 0, this.N - .001); this.moved = false; if (e.pointerType === 'mouse' && e.button === 0 && !this.isWall) { down = [e.clientX, pan.scrollLeft]; pan.setPointerCapture(e.pointerId); } });
    pan.addEventListener('pointermove', e => {
      if (down) { const k = e.clientX - down[0]; if (Math.abs(k) > 4) { this.moved = true; pan.classList.add('drag'); } if (this.moved) pan.scrollLeft = down[1] - k; }
      const q = e.pointerType === 'mouse' && !(down && this.moved) && this.at(e); if (!q || q[1] < 0 || q[1] >= 1440) { tip.hidden = true; return; } tip.textContent = this.hooks.label(this.d.first + q[0], q[1]); tip.hidden = false; const w = tip.offsetWidth, X = q[2] + 14 + w > this.W ? q[2] - w - 10 : q[2] + 14; tip.style.transform = `translate(${Math.max(X, 0)}px,${q[3] > 60 ? q[3] - 40 : q[3] + 20}px)`;
    });
    const up = () => { down = null; pan.classList.remove('drag'); }; pan.addEventListener('pointerup', up); pan.addEventListener('pointercancel', up); pan.addEventListener('pointerleave', () => { tip.hidden = true; });
    pan.addEventListener('click', e => { if (this.moved) return; const q = this.at(e); if (!q) return; const m = this.snap(q[0], clamp(Math.floor(q[1]), 0, 1439)); if (this.isWall) { this.m = m; this.c = q[0] + .5; this.aim = this.c; this.zoom(this.W < 600 ? 10 : 30); } else this.go(this.d.first + q[0], q[1] >= 0 && q[1] < 1440 ? m : undefined); });
    pan.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.zoom((this.isWall ? 380 : this.days) * Math.exp(e.deltaY * .008)); } else free(); }, { passive: false });
    pan.addEventListener('touchstart', e => { if (e.touches.length === 2) { pinch = spread(e) * (this.isWall ? 400 : this.days); this.moved = true; } }, { passive: true });
    pan.addEventListener('touchmove', e => { if (e.touches.length === 2 && pinch) { e.preventDefault(); this.zoom(Math.max(4, pinch / Math.max(20, spread(e)))); } }, { passive: false });
    pan.addEventListener('touchend', e => { if (e.touches.length < 2) pinch = 0; }, { passive: true });
    pan.addEventListener('gesturestart', e => e.preventDefault());
    pan.addEventListener('keydown', e => { const day = k => this.go(this.target + k), min = k => { this.m = clamp(this.m + k, 0, 1439); this.tick(); }, f = { ArrowLeft: () => day(-1), ArrowRight: () => day(1), ArrowUp: () => min(-15), ArrowDown: () => min(15), PageUp: () => day(-30), PageDown: () => day(30), Home: () => this.go(this.d.first), End: () => this.go(this.d.last), '+': () => this.step(-1), '=': () => this.step(-1), '-': () => this.step(1) }[e.key]; if (f && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); f(); } });
    let held = false; hand.addEventListener('pointerdown', e => { held = true; hand.setPointerCapture(e.pointerId); e.preventDefault(); hand.focus({ preventScroll: true }); }); hand.addEventListener('pointermove', e => { if (!held) return; const y = e.clientY - this.root.getBoundingClientRect().top; this.m = clamp(Math.round((y - HEAD) / this.PH * 288) * 5, 0, 1439); this.tick(); }); for (const t of ['pointerup', 'pointercancel']) hand.addEventListener(t, () => { held = false; });
    hand.addEventListener('keydown', e => { const k = { ArrowUp: -5, ArrowDown: 5, PageUp: -60, PageDown: 60 }[e.key]; if (k) { e.preventDefault(); this.m = clamp(this.m + k, 0, 1439); this.tick(); } });
  }
}
export { clock, longDate, shortDate };
