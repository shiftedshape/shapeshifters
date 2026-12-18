/*!
 * Orbit Ring v1.0 — thumbnails orbiting around the centre
 * Shapeshifters · shapeshifters.supply
 *
 * A handful of landscape thumbs (6–12) on a large ring around a centre point (e.g. a search bar).
 * The ring turns slowly; the top of the ring fades out (room for a headline), so the thumbs pass
 * along the sides and the bottom. Each thumb leans along the curve and turns towards the centre
 * in 3D; thumbs at the back are smaller and softer.
 * The visitor can spin the ring by dragging (it keeps going with momentum), steer it with the
 * cursor, and scrolling gives it a push. Hover is the same as Canvas Drift: the thumb blows up
 * and tilts towards the cursor with a sheen, and a design-tool selection frame with a badge +
 * file-name tag such as  [TEXTURES] grain-orbs.jpg  follows it.
 * Built on Canvas Drift (cards, hover, selection frame, grid). Plain DOM + CSS, no dependencies.
 *
 *   import OrbitRing from './orbit-ring.js'
 *   new OrbitRing(el, { items: [{ src, title, file, label, href }], count: 10, grid: 'dots' })
 */
import CanvasDrift from '../canvas-drift/canvas-drift.js';

const RING = {
  // ring
  count: 8,                // thumbs on the ring (items repeat when there are fewer)
  cx: 0.5,                 // ring centre, as a fraction of the width…
  cy: 0.55,                // …and of the height
  rx: 0.42,                // horizontal radius, fraction of the width
  ry: 0.36,                // vertical radius, fraction of the height
  cardWidth: 270,          // css px at the front of the ring
  aspect: 0.64,            // height / width (landscape)
  follow: 0.28,            // how much a thumb leans along the curve (0 = upright, 1 = fully tangent)
  turn: 16,                // degrees a thumb at the side turns towards the centre (3D)
  backScale: 0.62,         // size at the very back of the ring
  depthBlur: 1.5,          // css px of blur at the back (0 = off)
  hideTop: -0.1,           // the ring fades out above this height (sine of the angle: -1 top … 1 bottom)…
  fadeSpan: 0.4,           // …over this range, so the headline stays clear
  // motion
  speed: 5,                // degrees per second
  direction: 1,            // 1 = clockwise, -1 = counter-clockwise
  steer: 5,                // degrees per second added when the cursor is at the far left or right (0 = off)
  spinFriction: 1.6,       // how fast a spin from a drag or scroll settles
  scrollPush: 1,
  float: 1,
  mouseParallax: 18,       // css px the ring leans away from the cursor
  drag: 'ring',            // ring = drag to spin; none
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (a, n) => ((a % n) + n) % n;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const outCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const outBack = (t) => { t = clamp(t, 0, 1); const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const D2R = Math.PI / 180;

export default class OrbitRing extends CanvasDrift {
  constructor(el, options = {}) {
    super(el, { grid: 'dots', gridOpacity: 0.045, magnet: 0, ...RING, ...options });
    el.classList.add('or');
  }

  setOptions(next = {}) {
    const rebuild = ['count'].some((k) => k in next && next[k] !== this.o[k]);
    super.setOptions(next);
    if (rebuild) this._layout(true);
  }

  /* ---------- items & layout ---------- */
  _layout(force) {
    const o = this.o, w = this.el.clientWidth || 800, h = this.el.clientHeight || 500;
    if (!force && w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    if (!this.src.length) return;
    if (this.ang == null) { this.ang = 0; this.spin = 0; }
    const n = Math.max(3, Math.round(o.count));
    if (this.cards.length === n && !force) return;
    const prev = this.cards; this.cards = [];
    const frag = document.createDocumentFragment();
    for (let k = 0; k < n; k++) {
      const it = this.src[k % this.src.length];
      const old = prev[k] && prev[k].it === it ? prev[k] : null;
      const el = old ? old.el : this._card(it);
      frag.appendChild(el);
      this.cards.push({
        it, el, base: (k / n) * 360, ph: (k * 2.39996) % 6.283, fq: 0.6 + ((k * 0.618) % 1) * 0.5, hov: 0,
        delay: 0.1 + k * 0.07, glare: el._glare, wv: 1, vis: true, sx: 0, sy: 0, sw: 0, sh: 0, sr: 0, ss: 1, tx: 0, ty: 0, z: k + 1,
      });
    }
    this.itemsEl.textContent = ''; this.itemsEl.appendChild(frag);
    this.hot = this.sel = -1;
  }

  // ring geometry in css px (the centre leans away from the cursor)
  _geo() {
    const o = this.o, lk = this.look || [0, 0];
    return {
      cx: this.w * o.cx - lk[0] * o.mouseParallax,
      cy: this.h * o.cy - lk[1] * o.mouseParallax * 0.6,
      rx: Math.max(40, this.w * o.rx), ry: Math.max(30, this.h * o.ry),
    };
  }
  // angle of a point around the ring, in degrees (y down: 90 = bottom)
  _angleAt(x, y) { const g = this._geo(); return Math.atan2((y - g.cy) / g.ry, (x - g.cx) / g.rx) / D2R; }

  /* ---------- input ---------- */
  _bind() {
    this._listeners = [];
    const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); this._listeners.push([t, ev, fn, opt]); };
    const el = this.el;
    const pos = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    this.look = [0, 0]; this.lookT = [0, 0];
    on(window, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      if (e.clientY < r.top - 200 || e.clientY > r.bottom + 200) { this.lookT = [0, 0]; return; }
      this.lookT = [clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1)];
    }, { passive: true });
    this.scrollY = window.scrollY;
    on(window, 'scroll', () => {
      const y = window.scrollY, dy = y - this.scrollY; this.scrollY = y;
      if (!this.reduced) this.spin = clamp(this.spin + dy * this.o.scrollPush * 0.08 * this.o.direction, -60, 60);
    }, { passive: true });

    on(el, 'pointermove', (e) => {
      if (e.pointerType === 'mouse' || this.drag) this.ptr = pos(e);
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      const [x, y] = pos(e), now = performance.now(), dt = Math.max(1, now - d.t);
      // the thumbs follow the pointer around the ring
      let da = this._angleAt(x, y) - d.a; da = mod(da + 180, 360) - 180;
      this.ang += da;
      d.v = d.v * 0.6 + (da / dt * 1000) * 0.4;
      d.a += da; d.t = now; d.dist += Math.hypot(x - d.x, y - d.y); d.x = x; d.y = y;
      if (d.dist > 6) el.classList.add('is-drag');
    });
    on(el, 'pointerleave', () => { if (!this.drag) this.ptr = null; });
    on(el, 'pointerdown', (e) => {
      if (e.button > 0) return;
      const [x, y] = pos(e), hit = this._pick(x, y);
      if (this.o.drag === 'none') { this._down = { hit, t0: performance.now() }; return; }
      this.drag = { id: e.pointerId, x, y, a: this._angleAt(x, y), t: performance.now(), v: 0, dist: 0, hit, card: -1, t0: performance.now() };
      this.spin = 0;
      try { el.setPointerCapture(e.pointerId); } catch {}
    });
    const click = (hit) => {
      if (hit < 0) return;
      const it = this.cards[hit].it;
      if (this.o.onCardClick) this.o.onCardClick(it.i, this.o.items[it.i]);
      else if (this.o.linkOnClick && it.href) location.href = it.href;
    };
    const end = (e) => {
      const u = this._down; this._down = null;
      if (u && e.type === 'pointerup' && performance.now() - u.t0 < 450) click(u.hit);
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      this.drag = null; el.classList.remove('is-drag');
      if (performance.now() - d.t < 90) this.spin = clamp(d.v, -240, 240);
      if (e.pointerType !== 'mouse') { this.ptr = null; this._hold = performance.now() + 900; }
      if (e.type === 'pointerup' && d.dist < 6 && performance.now() - d.t0 < 450) click(d.hit);
    };
    on(el, 'pointerup', end); on(el, 'pointercancel', end);

    this.ro = new ResizeObserver(() => this._layout()); this.ro.observe(el);
    this.io = new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; }); this.io.observe(el);
    this.mo = new MutationObserver(() => requestAnimationFrame(() => { this._gridTile(); this._selKey = null; }));
    this.mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
    on(document, 'visibilitychange', () => { this.last = performance.now(); });
  }

  /* ---------- frame ---------- */
  _frame(now) {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this._frame);
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (!this.visible || document.hidden || !this.cards.length) return;
    const o = this.o, moving = !this.reduced;
    this.t += dt;
    const e = (k) => 1 - Math.exp(-k * dt);

    // turning: slow constant speed, slowed right down on hover, steered by the cursor, plus a spin
    const hovering = this.hot >= 0 && !this.drag;
    this.hoverK += ((hovering ? o.hoverSpeed : 1) - this.hoverK) * e(4);
    const look = moving ? this.lookT : [0, 0];
    this.look[0] += (look[0] - this.look[0]) * e(3); this.look[1] += (look[1] - this.look[1]) * e(3);
    if (!this.drag) {
      const base = moving ? (o.speed * o.direction + this.look[0] * o.steer) * this.hoverK : 0;
      this.ang += (base + this.spin) * dt;
      this.spin *= Math.exp(-o.spinFriction * dt);
      if (Math.abs(this.spin) < 0.05) this.spin = 0;
    }
    if (this.gTile) this.gridEl.style.backgroundPosition = '0px 0px';

    const want = this.drag ? (this.drag.dist > 6 ? -1 : this.drag.hit) : this.ptr ? this._pick(this.ptr[0], this.ptr[1]) : (this._hold && now < this._hold ? this.sel : -1);
    this.hot = want;

    const g = this._geo(), P = this.ptr, intro = o.intro && !this.reduced, age = (now - this.born) / 1000;
    const W0 = o.cardWidth, H0 = W0 * clamp(o.aspect, 0.3, 1.2);
    for (let k = 0; k < this.cards.length; k++) {
      const c = this.cards[k];
      c.hov += ((k === want ? 1 : 0) - c.hov) * e(9);
      const th = (c.base + this.ang) * D2R, sn = Math.sin(th), cs = Math.cos(th);
      const front = (sn + 1) / 2; // 0 back (top) … 1 front (bottom)
      const fl = moving ? o.float : 0, t = this.t * c.fq + c.ph;
      const x = g.cx + g.rx * cs + Math.sin(t) * 4 * fl;
      const y = g.cy + g.ry * sn + Math.cos(t * 0.8) * 5 * fl;
      if (Math.abs(x - c.sx) > this.w * 0.5 || Math.abs(y - c.sy) > this.h * 0.5) c.jump = now;
      const depthS = o.backScale + (1 - o.backScale) * front;
      const w = W0 * depthS, hgt = H0 * depthS;
      // lean along the curve (upright at the bottom) and turn towards the centre in 3D
      const r = (mod(th / D2R - 90 + 180, 360) - 180) * o.follow * (1 - c.hov * 0.85) + Math.sin(t * 0.7) * 0.8 * fl * (1 - c.hov);
      const turnY = -cs * o.turn * (1 - c.hov);
      let tx = 0, ty = turnY;
      if (k === want && P) {
        const a = -c.sr * D2R, dx = P[0] - c.sx, dy = P[1] - c.sy;
        const lx = (dx * Math.cos(a) - dy * Math.sin(a)) / (w / 2), ly = (dx * Math.sin(a) + dy * Math.cos(a)) / (hgt / 2);
        ty = clamp(lx, -1, 1) * o.tilt; tx = clamp(-ly, -1, 1) * o.tilt;
        c.gx = clamp(lx, -1, 1); c.gy = clamp(ly, -1, 1);
      }
      c.tx += (tx - c.tx) * e(10); c.ty += (ty - c.ty) * e(10);
      // the top of the ring fades out, so the headline stays clear
      let op = smooth((sn - (o.hideTop - o.fadeSpan)) / Math.max(0.01, o.fadeSpan));
      op = Math.max(op, c.hov);
      let s = 1 + c.hov * (o.hoverScale - 1);
      if (intro) { const p = (age - c.delay) / 0.8; s *= 0.8 + 0.2 * outBack(p); op *= outCubic(p * 1.4); }
      c.wv = op; c.sx = x; c.sy = y; c.sw = w; c.sh = hgt; c.sr = r; c.ss = s;
      c.vis = op > 0.04 && x > -w && x < this.w + w && y > -hgt && y < this.h + hgt;
      if (!c.vis && c.hidden) continue;
      c.hidden = !c.vis;
      const st = c.el.style;
      st.width = w.toFixed(1) + 'px'; st.height = hgt.toFixed(1) + 'px';
      st.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - hgt / 2).toFixed(1)}px,0) perspective(${o.perspective}px) rotateX(${c.tx.toFixed(2)}deg) rotateY(${c.ty.toFixed(2)}deg) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
      st.opacity = op < 1 ? op.toFixed(3) : '';
      st.visibility = c.vis ? '' : 'hidden';
      const blur = o.depthBlur * (1 - front) * (1 - c.hov);
      st.filter = blur > 0.25 ? `blur(${blur.toFixed(2)}px)` : '';
      if (c.glare) {
        c.glare.style.opacity = (c.hov * o.glare).toFixed(3);
        if (c.hov > 0.01) c.glare.style.background = `radial-gradient(circle at ${((c.gx || 0) * 50 + 50).toFixed(1)}% ${((c.gy || 0) * 50 + 50).toFixed(1)}%, rgba(255,255,255,.55), rgba(255,255,255,0) 60%)`;
      }
      const z = (c.hov > 0.01 ? 100000 : 0) + Math.round(front * 1000) + 1;
      if (z !== c.zs) { c.zs = z; st.zIndex = z; c.el.classList.toggle('is-hot', z >= 100000); }
    }
    if (o.selection) this._selection(now, want);
    else this.selEl.classList.remove('on');
    this.el.style.cursor = this.drag && this.drag.dist > 6 ? '' : want >= 0 && (o.linkOnClick || o.onCardClick) ? 'pointer' : o.drag === 'ring' ? 'grab' : '';
  }
}
