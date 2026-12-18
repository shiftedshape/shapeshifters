/*!
 * Stage Board v1.0 — fixed thumbs on a board that moves opposite the cursor
 * Shapeshifters · shapeshifters.supply
 *
 * The Selection Stage "board" (as on shiftedshape.com): thumbs sit at fixed positions around the
 * centre copy, each with its own size and rotation, and the whole board drifts opposite to the
 * cursor (thumbs at slightly different depths), so thumbs placed off-screen slide into view.
 * While a thumb is hovered the board holds still and eases back into following the cursor after.
 * Thumbs drop in on load. Drag a thumb to move it.
 * Hover is the same as Canvas Drift: the thumb blows up and tilts towards the cursor with a sheen,
 * and a design-tool selection frame with a badge + file-name tag such as  [TEXTURES] grain.jpg.
 * Built on Canvas Drift (cards, hover, selection frame, grid). Plain DOM + CSS, no dependencies.
 *
 * Layers use Selection Stage's board format: x / y = top-left corner in % of the stage (beyond
 * 0–100 = off screen until the board drifts there), width in % of the stage width (clamped by
 * board.minBasis / maxBasis), rotation in degrees, optional depth (1 = normal speed) and aspect
 * (width / height; default = the image's own), mobile: 'Show' | 'Hide'.
 *
 *   import StageBoard from './stage-board.js'
 *   new StageBoard(el, { items: [{ src, title, file, label, href }], layers: [{ x: 4, y: 6, width: 18, rotation: -3 }] })
 */
import CanvasDrift from '../canvas-drift/canvas-drift.js';

const BOARD = {
  layers: [],              // [{ item?, x, y, width, rotation?, depth?, aspect?, mobile? }] — item = index into items
  board: {
    range: [0.3, 0.2],     // how far the board shifts at the edges, as a share of the stage width / height
    ease: 2.6,             // how quickly it follows (lower = floatier)
    depth: 0.25,           // layers move at slightly different speeds (a layer's own depth wins)
    invert: true,          // move opposite to the cursor
    minBasis: 720,         // layer widths are % of the stage width, clamped to this range (px)
    maxBasis: 1680,
    mobileScale: 1.15,
    mobileSquash: 1,       // phones: y positions pulled towards the middle (0.6 = rows 40% closer)
    mobileBreakpoint: 760,
    idleDrift: true,       // drift slowly on touch screens
    holdOnHover: 0.12,     // while a thumb is hovered the board follows at this share (0 = stops, 1 = no hold)
    releaseTime: 1.1,      // s: after a hover the board eases back into following the cursor
  },
  introDrop: { delay: 0.15, stagger: 0.07, bounce: 0.4, distance: 60 },
  float: 0,                // thumbs bob gently on their own (0 = still, like shiftedshape.com)
  drag: 'cards',           // cards = drag single thumbs; none
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const D2R = Math.PI / 180;
const outCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const outBackK = (t, k) => { t = clamp(t, 0, 1); const c = 1.70158 * k * 2.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

export default class StageBoard extends CanvasDrift {
  constructor(el, options = {}) {
    const board = { ...BOARD.board, ...(options.board || {}) };
    super(el, { grid: 'dots', gridOpacity: 0.045, magnet: 0, ...BOARD, ...options, board });
    el.classList.add('sb');
  }

  setOptions(next = {}) {
    if (next.board) next = { ...next, board: { ...this.o.board, ...next.board } };
    const relayout = ['layers', 'board'].some((k) => k in next);
    super.setOptions(next);
    if (relayout) this._layout(true);
  }

  /* ---------- items & layout ---------- */
  _layout(force) {
    const o = this.o, b = o.board, w = this.el.clientWidth || 800, h = this.el.clientHeight || 500;
    if (!force && w === this.w && h === this.h) return;
    const first = !this.cards.length || force;
    this.w = w; this.h = h;
    if (!this.src.length) return;
    if (!this.off) { this.off = { x: 0, y: 0 }; this.offT = { x: 0, y: 0 }; }
    this.mobile = w < b.mobileBreakpoint;
    this.basis = clamp(w, b.minBasis, b.maxBasis) * (this.mobile ? b.mobileScale : 1);
    const layers = (o.layers && o.layers.length ? o.layers : this._defaultLayers()).filter(Boolean);
    if (first) {
      const prev = this.cards; this.cards = [];
      const frag = document.createDocumentFragment(), r = rng(o.seed * 31 + 5), used = new Set();
      layers.forEach((L, k) => { if (Number.isInteger(L.item) && L.item >= 0 && L.item < this.src.length) used.add(L.item); });
      let next = 0;
      const pick = (L) => {
        if (Number.isInteger(L.item) && L.item >= 0 && L.item < this.src.length) return this.src[L.item];
        while (used.has(next % this.src.length) && used.size < this.src.length) next++;
        const it = this.src[next % this.src.length]; used.add(next % this.src.length); next++; return it;
      };
      layers.forEach((L, k) => {
        const it = pick(L);
        const old = prev[k] && prev[k].it === it ? prev[k] : null;
        const el = old ? old.el : this._card(it);
        frag.appendChild(el);
        const spread = b.depth ?? 0.25;
        this.cards.push({
          it, el, L, k, ph: r() * 6.283, fq: 0.6 + r() * 0.5, hov: 0, glare: el._glare, wv: 1, vis: true,
          depth: Number.isFinite(+L.depth) && +L.depth > 0 ? +L.depth : 1 + (r() - 0.5) * 2 * spread,
          dx: 0, dy: 0, sx: 0, sy: 0, sw: 0, sh: 0, sr: 0, ss: 1, tx: 0, ty: 0,
          delay: (o.introDrop.delay || 0) + k * (o.introDrop.stagger || 0), z: k + 1,
        });
      });
      this.itemsEl.textContent = ''; this.itemsEl.appendChild(frag);
      this.cards.forEach((c) => { c.el.style.zIndex = c.z; });
      this.hot = this.sel = -1;
    }
    for (const c of this.cards) {
      const L = c.L;
      c.hide = this.mobile && String(L.mobile || '').toLowerCase() === 'hide';
      c.w = (clamp(+L.width || 15, 1, 100) / 100) * this.basis;
      const ly = this.mobile ? 50 + ((+L.y || 0) - 50) * (b.mobileSquash ?? 1) : (+L.y || 0);
      c.bx = ((+L.x || 0) / 100) * w; c.by = (ly / 100) * h;
      c.rot = +L.rotation || 0;
    }
  }

  _defaultLayers() {
    // shiftedshape.com's board
    return [
      { x: -7.5, y: 2.4, width: 22.5, rotation: 6 },
      { x: 35.8, y: 6.3, width: 13.8, rotation: 2 },
      { x: 71, y: 2, width: 19.5, rotation: -12 },
      { x: -1.4, y: 63.4, width: 13, rotation: 0, mobile: 'Hide' },
      { x: 23, y: 75, width: 9.4, rotation: 5 },
      { x: 50.8, y: 75, width: 13.2, rotation: 2 },
      { x: 76.7, y: 66, width: 18, rotation: -5 },
      { x: 104, y: 42.6, width: 16, rotation: 4, mobile: 'Hide' },
      { x: -30, y: 30, width: 15.5, rotation: -4, mobile: 'Hide' },
      { x: 44, y: 102, width: 18, rotation: -2, mobile: 'Hide' },
    ];
  }

  // where the board wants to be for a pointer position (stage px)
  _target(p) {
    const r = this.o.board.range || [0.3, 0.2], k = this.o.board.invert === false ? 1 : -1;
    return { x: k * (p[0] / this.w - 0.5) * 2 * r[0] * this.w, y: k * (p[1] / this.h - 0.5) * 2 * r[1] * this.h };
  }

  /* ---------- input ---------- */
  _bind() {
    this._listeners = [];
    const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); this._listeners.push([t, ev, fn, opt]); };
    const el = this.el;
    const pos = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    this.look = [0, 0]; this.lookT = [0, 0];
    // the board follows the cursor wherever it is over the hero (also over the copy)
    on(window, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      if (e.clientY < r.top - 120 || e.clientY > r.bottom + 120 || e.clientX < r.left - 120 || e.clientX > r.right + 120) return;
      const p = [clamp(e.clientX - r.left, 0, r.width), clamp(e.clientY - r.top, 0, r.height)];
      this.boardP = p; this.mouseSeen = true;
    }, { passive: true });

    on(el, 'pointermove', (e) => {
      if (e.pointerType === 'mouse' || this.drag) this.ptr = pos(e);
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      const [x, y] = pos(e), now = performance.now(), dt = Math.max(1, now - d.t);
      const dx = x - d.x, dy = y - d.y;
      const c = this.cards[d.card]; c.bx += dx; c.by += dy;
      d.vx = d.vx * 0.6 + (dx / dt * 1000) * 0.4; d.vy = d.vy * 0.6 + (dy / dt * 1000) * 0.4;
      d.x = x; d.y = y; d.t = now; d.dist += Math.hypot(dx, dy);
    });
    on(el, 'pointerleave', () => { if (!this.drag) this.ptr = null; });
    on(el, 'pointerdown', (e) => {
      if (e.button > 0) return;
      const [x, y] = pos(e), hit = this._pick(x, y);
      if (this.o.drag === 'none' || hit < 0 || (e.pointerType !== 'mouse' && this.mobile)) { this._down = { hit, t0: performance.now() }; return; }
      this.drag = { id: e.pointerId, x, y, t: performance.now(), vx: 0, vy: 0, dist: 0, hit, card: hit, t0: performance.now() };
      this.cards[hit].front = ++this.front;
      try { el.setPointerCapture(e.pointerId); } catch {}
      el.classList.add('is-drag');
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
    const o = this.o, b = o.board, moving = !this.reduced;
    this.t += dt;
    const e = (k) => 1 - Math.exp(-k * dt);

    const want = this.drag ? this.drag.hit : this.ptr ? this._pick(this.ptr[0], this.ptr[1]) : (this._hold && now < this._hold ? this.sel : -1);
    // hover hold: freeze the board's target where it was, follow only a share of the cursor after that,
    // and ease back into full follow over releaseTime once the thumb is let go
    const hold = b.holdOnHover === true ? 0 : (b.holdOnHover ?? 0.12);
    if (want !== this.hot) {
      if (want >= 0 && this.hot < 0 && this.boardP && hold !== 1) { this.anchor = { off: { ...this.offT }, t: this._target(this.boardP) }; this.release = null; }
      else if (want < 0 && this.hot >= 0 && this.anchor) { this.release = { off: this.anchor.off, t: this.anchor.t, t0: now }; this.anchor = null; }
    }
    this.hot = want;
    if (moving) {
      if (this.boardP) {
        const t = this._target(this.boardP);
        if (this.anchor) this.offT = { x: this.anchor.off.x + (t.x - this.anchor.t.x) * hold, y: this.anchor.off.y + (t.y - this.anchor.t.y) * hold };
        else if (this.release) {
          const R = this.release, k = clamp((now - R.t0) / 1000 / Math.max(0.01, b.releaseTime ?? 1.1), 0, 1);
          const g = hold + (1 - hold) * k * k * (3 - 2 * k);
          this.offT = { x: R.off.x + (t.x - R.t.x) * g, y: R.off.y + (t.y - R.t.y) * g };
          if (k >= 1) this.release = null;
        } else this.offT = t;
      } else if (b.idleDrift && !this.mouseSeen) {
        // touch screens: a slow wander
        const r = b.range || [0.3, 0.2], s = this.t;
        this.offT = { x: Math.sin(s * 0.13) * r[0] * this.w * 0.35, y: Math.sin(s * 0.09 + 1.3) * r[1] * this.h * 0.35 };
      }
      const k = e(b.ease ?? 2.6);
      this.off.x += (this.offT.x - this.off.x) * k; this.off.y += (this.offT.y - this.off.y) * k;
    }
    if (this.gTile) this.gridEl.style.backgroundPosition = '0px 0px';

    const P = this.ptr, intro = o.intro && !this.reduced, age = (now - this.born) / 1000, D = o.introDrop || {};
    for (let k = 0; k < this.cards.length; k++) {
      const c = this.cards[k];
      if (c.hide) { if (!c.hidden) { c.el.style.visibility = 'hidden'; c.hidden = true; } c.vis = false; continue; }
      c.hov += ((k === want ? 1 : 0) - c.hov) * e(9);
      const ar = c.L.aspect > 0 ? 1 / c.L.aspect : clamp(this.aspect.get(c.it.src) || 0.7, 0.4, 1.6);
      const w = c.w, hgt = w * ar;
      const fl = moving ? o.float : 0, t = this.t * c.fq + c.ph;
      let iy = 0, op = 1, s = 1 + c.hov * (o.hoverScale - 1);
      if (intro) {
        const p = (age - c.delay) / 0.75;
        iy = -(1 - outBackK(p, D.bounce ?? 0.4)) * (D.distance ?? 60);
        op = outCubic(p * 1.6);
      }
      const x = c.bx + this.off.x * c.depth + w / 2 + Math.sin(t) * 4 * fl;
      const y = c.by + this.off.y * c.depth + hgt / 2 + iy + Math.cos(t * 0.8) * 4 * fl;
      const r = c.rot * (1 - c.hov * 0.5) + Math.sin(t * 0.7) * 0.6 * fl * (1 - c.hov);
      let tx = 0, ty = 0;
      const dragging = this.drag && this.drag.card === k;
      if (dragging) { ty = clamp(this.drag.vx / 90, -1, 1) * o.tilt; tx = clamp(-this.drag.vy / 90, -1, 1) * o.tilt; }
      else if (k === want && P) {
        const a = -c.sr * D2R, dx = P[0] - c.sx, dy = P[1] - c.sy;
        const lx = (dx * Math.cos(a) - dy * Math.sin(a)) / (w / 2), ly = (dx * Math.sin(a) + dy * Math.cos(a)) / (hgt / 2);
        ty = clamp(lx, -1, 1) * o.tilt; tx = clamp(-ly, -1, 1) * o.tilt;
        c.gx = clamp(lx, -1, 1); c.gy = clamp(ly, -1, 1);
      }
      c.tx += (tx - c.tx) * e(10); c.ty += (ty - c.ty) * e(10);
      c.wv = op; c.sx = x; c.sy = y; c.sw = w; c.sh = hgt; c.sr = r; c.ss = s;
      c.vis = op > 0.02 && x > -w && x < this.w + w && y > -hgt && y < this.h + hgt;
      if (!c.vis && c.hidden) continue;
      c.hidden = !c.vis;
      const st = c.el.style;
      st.width = w.toFixed(1) + 'px'; st.height = hgt.toFixed(1) + 'px';
      st.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - hgt / 2).toFixed(1)}px,0) perspective(${o.perspective}px) rotateX(${c.tx.toFixed(2)}deg) rotateY(${c.ty.toFixed(2)}deg) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
      st.opacity = op < 1 ? op.toFixed(3) : '';
      st.visibility = c.vis ? '' : 'hidden';
      if (c.glare) {
        c.glare.style.opacity = (c.hov * o.glare).toFixed(3);
        if (c.hov > 0.01) c.glare.style.background = `radial-gradient(circle at ${((c.gx || 0) * 50 + 50).toFixed(1)}% ${((c.gy || 0) * 50 + 50).toFixed(1)}%, rgba(255,255,255,.55), rgba(255,255,255,0) 60%)`;
      }
      const z = (c.hov > 0.01 || dragging ? 100000 : 0) + (c.front || 0) * 1000 + c.z;
      if (z !== c.zs) { c.zs = z; st.zIndex = z; c.el.classList.toggle('is-hot', z >= 100000); }
    }
    if (o.selection) this._selection(now, want);
    else this.selEl.classList.remove('on');
    this.el.style.cursor = this.drag ? '' : want >= 0 && o.drag === 'cards' ? 'grab' : want >= 0 && (o.linkOnClick || o.onCardClick) ? 'pointer' : '';
  }
}
