/*!
 * Canvas Drift v1.2 — infinite design-studio canvas
 * Shapeshifters · shapeshifters.supply
 *
 * Thumbnails scattered over an endless canvas that drifts slowly in a wandering direction,
 * over a design-tool grid (lines, dots, crosses or the full "studio" grid) that stands still
 * (or pans along with `gridMoves`).
 * Thumbs sit at slightly different depths (parallax) and float on their own. The canvas reacts to
 * the visitor: layers lean away from the cursor, nearby thumbs lean towards it (magnetic) and
 * scrolling pushes the drift. A hovered thumb blows up and tilts in perspective towards the
 * cursor; drag a single thumb to move or throw it (or `drag: 'canvas'` to pan the lot).
 * Hovering a thumb also selects it like a design tool (Selection Stage style):
 * outline, anchors (round or square), an optional pivot and bezier tangent handles, and a
 * badge + file-name tag such as  [TEXTURES] grain-orbs.jpg.
 * Plain DOM + CSS transforms, zero dependencies. Light and dark: the grid uses the text colour.
 *
 *   import CanvasDrift from './canvas-drift.js'
 *   new CanvasDrift(el, { items: [{ src, title, file, label, href }], grid: 'studio' })
 */

const DEFAULTS = {
  items: [],               // [{ src, title?, file?, label?, href?, color? }]
  // motion
  speed: 14,               // css px/s the canvas drifts
  wander: 1,               // how much the drift direction turns over time (0 = straight line)
  hoverSpeed: 0.15,        // drift multiplier while a thumb is hovered
  parallax: 0.22,          // depth spread: thumbs move at (1 ± parallax) of the canvas speed
  float: 1,                // each thumb bobs and rocks on its own
  drag: 'cards',           // cards = drag and throw single thumbs; canvas = pan the whole canvas; none
  throwFriction: 2.2,      // how fast a throw settles
  // reacting to the visitor
  hoverScale: 1.14,        // a hovered thumb blows up to this scale…
  tilt: 12,                // …and tilts towards the cursor, up to this many degrees
  perspective: 900,        // css px, depth of the tilt
  glare: 0.35,             // light sheen that follows the cursor on a hovered thumb
  mouseParallax: 28,       // css px the layers lean away from the cursor (deeper layers less)
  magnet: 0.6,             // thumbs near the cursor lean towards it (0 = off)
  scrollParallax: 0.3,     // layers move at different speeds while the page scrolls
  scrollPush: 1,           // scrolling gives the drift a push in the scroll direction
  intro: true,             // thumbs drop in on load
  // a quieter side (e.g. behind a headline): thumbs thin out towards the left edge
  thin: 0,                 // share of thumbs that fade away at the left (0 = even spread, 1 = left side empty)
  thinFrom: 0.3,           // fraction of the width: fully thinned left of this…
  thinTo: 0.65,            // …and full density right of this
  // layout
  cardMin: 170,            // css px, thumb widths are random in [cardMin, cardMax]
  cardMax: 280,
  rotate: 7,               // max tilt in degrees
  density: 1,              // thumbs per area, 1 ≈ one per cell of 1.45 × the average thumb width
  radius: 10,
  seed: 7,
  placeholder: '',         // background behind a loading image ('' = CSS var --cd-placeholder)
  // grid
  grid: 'studio',          // studio | lines | dots | cross | none
  gridSize: 48,
  gridOpacity: 0.09,       // of the text colour
  gridMajor: 4,            // studio: every Nth line is stronger (0 = off)
  gridMoves: false,        // true = the grid pans with the canvas; false = it stays put and the thumbs drift over it
  // selection
  selection: true,
  colors: ['#9B6BFF', '#5EF8B0'], // per label, in order: frame, handles' stroke, badge
  labels: [],              // badge text, repeats in order over the items; an item's `label` wins
  labelSize: 13,           // css px of the badge text (the file name is a touch larger)
  uppercase: true,
  showFile: true,          // file name (or title) next to the badge
  showSize: false,         // W × H under the frame
  handles: 'round',        // round = anchors where the corners curve (rounded rect path); box = 8 square handles
  tangents: false,         // bezier tangent handles with solid dots on the anchors
  pivot: true,             // white centre point
  linkOnClick: false,      // a click (not a drag) opens the item's href
  onCardClick: null,       // (index, item) => void
};

const CSS = `
.cd{position:relative;overflow:hidden;touch-action:pan-y;-webkit-user-select:none;user-select:none;isolation:isolate}
.cd.is-drag{cursor:grabbing}
.cd-grid{position:absolute;inset:0;pointer-events:none;background-repeat:repeat}
.cd-items{position:absolute;inset:0;-webkit-mask-image:var(--cd-mask,none);mask-image:var(--cd-mask,none)}
.cd-card{position:absolute;left:0;top:0;border-radius:var(--cd-r);overflow:hidden;background:var(--cd-placeholder,#e8e5db);box-shadow:var(--cd-shadow,0 1px 2px rgba(0,0,0,.08),0 12px 32px -8px rgba(0,0,0,.22));will-change:transform;transform-origin:50% 50%;backface-visibility:hidden}
.cd-card img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;-webkit-user-drag:none}
.cd-glare{position:absolute;inset:0;pointer-events:none;opacity:0;mix-blend-mode:soft-light}
.cd-card.is-hot{box-shadow:var(--cd-shadow-hot,0 2px 4px rgba(0,0,0,.1),0 26px 60px -12px rgba(0,0,0,.35))}
.cd-sel{position:absolute;left:0;top:0;pointer-events:none;transform-origin:50% 50%;opacity:0;transition:opacity .28s ease;--c:#9B6BFF}
.cd-sel.on{opacity:1;transition-duration:.12s}
.cd-sel svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.cd-out{fill:none;stroke:var(--c);stroke-width:1.75}
.cd-sel.halo .cd-out,.cd-sel.halo .cd-h,.cd-sel.halo .cd-t{filter:drop-shadow(0 0 .6px rgba(0,0,0,.55))}
.cd-h{position:absolute;width:11px;height:11px;margin:-5.5px 0 0 -5.5px;background:#fff;border:2px solid var(--c);border-radius:50%;box-sizing:border-box}
.cd-sel.box .cd-h{width:10px;height:10px;margin:-5px 0 0 -5px;border-width:1.5px;border-radius:1.5px}
.cd-t{position:absolute;height:1.25px;background:var(--c);transform-origin:0 50%;margin-top:-.6px}
.cd-t::after{content:"";position:absolute;right:-3.5px;top:-3px;width:7px;height:7px;border-radius:50%;background:var(--c)}
.cd-pv{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35)}
.cd-tag{position:absolute;left:-1px;bottom:100%;margin-bottom:14px;display:flex;align-items:center;gap:.85em;white-space:nowrap;font:500 calc(var(--cd-ls)*1.08)/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:var(--cd-file,var(--c));letter-spacing:.01em}
.cd-tag b{background:var(--c);color:var(--cd-on,#fff);font:700 var(--cd-ls)/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.07em;padding:.6em .7em .52em;border-radius:.42em}
.cd-sel.upper .cd-tag b{text-transform:uppercase}
.cd-tag b:empty,.cd-tag span:empty{display:none}
.cd-size{position:absolute;left:50%;top:100%;margin-top:12px;transform:translateX(-50%);background:var(--c);color:var(--cd-on,#fff);font:500 10px/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;padding:4px 6px;border-radius:4px;white-space:nowrap}
.cd-sel.form .cd-out{stroke-dasharray:1;animation:cd-draw .45s cubic-bezier(.3,.7,.2,1) both}
.cd-sel.form .cd-h,.cd-sel.form .cd-pv{animation:cd-pop .34s cubic-bezier(.3,1.6,.5,1) both;animation-delay:calc(90ms + var(--i,0) * 32ms)}
.cd-sel.form .cd-t{animation:cd-grow .4s cubic-bezier(.3,1.5,.5,1) both;animation-delay:calc(260ms + var(--i,0) * 30ms)}
.cd-sel.form .cd-tag{animation:cd-rise .4s cubic-bezier(.2,.9,.3,1) both;animation-delay:.14s}
.cd-sel.form .cd-size{animation:cd-fade .4s ease both;animation-delay:.2s}
@keyframes cd-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes cd-pop{from{transform:scale(0)}to{transform:scale(1)}}
@keyframes cd-grow{from{transform:rotate(var(--a)) scaleX(0)}to{transform:rotate(var(--a)) scaleX(1)}}
@keyframes cd-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes cd-fade{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.cd-sel.form *{animation:none!important}}`;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (a, n) => ((a % n) + n) % n;
const outCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const outBack = (t) => { t = clamp(t, 0, 1); const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

function parseColor(c) {
  const m = String(c).trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    let h = m[1]; if (h.length === 3) h = h.replace(/./g, (x) => x + x);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const r = String(c).match(/rgba?\(([^)]+)\)/);
  if (r) return r[1].split(/[ ,/]+/).slice(0, 3).map(Number);
  return [128, 128, 128];
}
const luma = (c) => { const [r, g, b] = parseColor(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

export default class CanvasDrift {
  constructor(el, options = {}) {
    this.el = el;
    this.o = { ...DEFAULTS, ...options };
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.cam = [0, 0]; this.throw = [0, 0]; this.hoverK = 1; this.t = 0; this.cards = [];
    this.ptr = null; this.hot = -1; this.sel = -1; this.running = true; this.visible = true; this.front = 0;
    const doc = el.ownerDocument || document;
    if (!doc.getElementById('canvas-drift-css')) {
      const st = doc.createElement('style'); st.id = 'canvas-drift-css'; st.textContent = CSS; doc.head.appendChild(st);
    }
    el.classList.add('cd');
    this.gridEl = this._div('cd-grid', el);
    this.itemsEl = this._div('cd-items', el);
    this._buildSelection();
    this._bind();
    this._style();
    this._build();
    this.last = performance.now(); this.born = this.last;
    this._frame = this._frame.bind(this);
    this.raf = requestAnimationFrame(this._frame);
  }

  setOptions(next = {}) {
    const rebuild = ['items', 'cardMin', 'cardMax', 'rotate', 'density', 'seed', 'labels', 'colors'].some((k) => k in next && next[k] !== this.o[k]);
    Object.assign(this.o, next);
    this._style();
    if (rebuild) this._build(); else this._layout();
  }
  destroy() {
    this.running = false; cancelAnimationFrame(this.raf);
    this.ro && this.ro.disconnect(); this.io && this.io.disconnect(); this.mo && this.mo.disconnect();
    for (const [t, ev, fn, opt] of this._listeners) t.removeEventListener(ev, fn, opt);
    this.gridEl.remove(); this.itemsEl.remove(); this.selEl.remove();
    this.el.classList.remove('cd', 'is-drag');
  }

  _div(cls, parent) { const d = document.createElement('div'); d.className = cls; parent && parent.appendChild(d); return d; }

  /* ---------- items & layout ---------- */
  _build() {
    const o = this.o;
    this.itemsEl.textContent = '';
    this.src = o.items.filter((it) => it && it.src).map((it, i) => {
      const label = it.label ?? (o.labels.length ? o.labels[i % o.labels.length] : '');
      const li = o.labels.length && it.label == null ? i % o.labels.length : i;
      return { ...it, label, color: it.color || o.colors[li % o.colors.length] || '#9B6BFF', i };
    });
    this.aspect = new Map();
    this._layout(true);
  }

  _layout(force) {
    const o = this.o, w = this.el.clientWidth || 800, h = this.el.clientHeight || 500;
    if (!force && w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    if (!this.src.length) return;
    // one thumb per cell; cells scale with the thumbs, so smaller thumbs keep the same fill
    const cell = (o.cardMin + o.cardMax) * 0.72 / Math.sqrt(Math.max(0.2, o.density));
    const margin = o.cardMax * 0.8 + 40;
    const cols = Math.max(2, Math.ceil((w + 2 * margin) / cell)), rows = Math.max(2, Math.ceil((h + 2 * margin) / cell));
    this.TW = cols * cell; this.TH = rows * cell; this.margin = margin;
    const r = rng(o.seed * 9973 + 1);
    // spread the items over the cells without repeating a neighbour
    const n = cols * rows, order = [];
    while (order.length < n) {
      const pass = this.src.map((_, i) => i).sort(() => r() - 0.5);
      if (order.length && pass[0] === order[order.length - 1]) pass.push(pass.shift());
      order.push(...pass);
    }
    const prev = this.cards; this.cards = [];
    const kr = rng(o.seed * 7919 + 3); // separate stream: changing `thin` never reshuffles the layout
    const frag = document.createDocumentFragment();
    for (let k = 0; k < n; k++) {
      const cx = k % cols, cy = Math.floor(k / cols);
      const it = this.src[order[k]];
      const old = prev[k] && prev[k].it === it ? prev[k] : null;
      const el = old ? old.el : this._card(it);
      frag.appendChild(el);
      const width = o.cardMin + r() * Math.max(0, o.cardMax - o.cardMin);
      this.cards.push({
        it, el,
        x: (cx + 0.5 + (r() - 0.5) * 0.5) * cell, y: (cy + 0.5 + (r() - 0.5) * 0.5) * cell,
        width, depth: 1 + (r() * 2 - 1) * o.parallax,
        rot: (r() * 2 - 1) * o.rotate, ph: r() * 6.283, fq: 0.6 + r() * 0.5, hov: 0,
        keep: kr() * 0.8, wv: 1,
        delay: Math.min(0.9, k * 0.03) + r() * 0.2, glare: el._glare, front: 0, vx: 0, vy: 0, sx: 0, sy: 0, sw: 0, sh: 0, sr: 0, ss: 1,
      });
    }
    this.itemsEl.textContent = ''; this.itemsEl.appendChild(frag);
    // deeper thumbs (moving slower) sit behind
    this.cards.slice().sort((a, b) => a.depth - b.depth).forEach((c, z) => { c.z = z + 1; c.el.style.zIndex = c.z; });
    this.hot = this.sel = -1;
  }

  _card(it) {
    const el = this._div('cd-card');
    const img = new Image();
    img.decoding = 'async'; img.alt = ''; img.draggable = false;
    img.onload = () => { this.aspect.set(it.src, img.naturalHeight / img.naturalWidth || 0.72); };
    img.src = it.src;
    el.appendChild(img);
    el._glare = this._div('cd-glare', el);
    return el;
  }

  /* ---------- look ---------- */
  _style() {
    const o = this.o, s = this.el.style;
    s.setProperty('--cd-r', o.radius + 'px');
    s.setProperty('--cd-ls', o.labelSize + 'px');
    if (o.placeholder) s.setProperty('--cd-placeholder', o.placeholder);
    this.selEl.classList.toggle('box', o.handles === 'box');
    this.selEl.classList.toggle('upper', !!o.uppercase);
    this._gridTile();
    this._selKey = null;
  }

  // The grid tile is an SVG in the current text colour, rebuilt when the theme changes
  _gridTile() {
    const o = this.o, ink = getComputedStyle(this.el).color || '#151515';
    this.ink = ink;
    this.light = luma(ink) < 0.4; // dark text = light ground
    if (o.grid === 'none' || !o.gridSize) { this.gridEl.style.backgroundImage = 'none'; this.gTile = 0; return; }
    const g = Math.max(8, o.gridSize), M = o.grid === 'studio' && o.gridMajor > 1 ? o.gridMajor : 1, T = g * M;
    const [r, gg, b] = parseColor(ink), a = clamp(o.gridOpacity, 0, 1);
    const col = (k) => `rgba(${r},${gg},${b},${clamp(a * k, 0, 1).toFixed(3)})`;
    let body = '';
    for (let i = 0; i < M; i++) {
      const p = i * g + 0.5, major = M > 1 && i === 0;
      if (o.grid === 'lines' || o.grid === 'studio') {
        const c = col(o.grid === 'studio' ? (major ? 1 : 0.55) : 1);
        body += `<path d="M0 ${p}H${T}M${p} 0V${T}" stroke="${c}" stroke-width="1"/>`;
      }
    }
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
      const x = i * g + 0.5, y = j * g + 0.5;
      if (o.grid === 'dots') body += `<circle cx="${x}" cy="${y}" r="${g < 24 ? 0.9 : 1.25}" fill="${col(2.4)}"/>`;
      if (o.grid === 'cross' || o.grid === 'studio') {
        const k = o.grid === 'studio' ? 3.5 : 4;
        const c = col(o.grid === 'studio' ? 2.6 : 2.2);
        const pts = [[x, y], [x + T, y], [x, y + T], [x + T, y + T]]; // wrap the marks at the tile edges
        for (const [px, py] of pts) body += `<path d="M${px - k} ${py}H${px + k}M${px} ${py - k}V${py + k}" stroke="${c}" stroke-width="1"/>`;
      }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="0 0 ${T} ${T}">${body}</svg>`;
    this.gridEl.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    this.gridEl.style.backgroundSize = `${T}px ${T}px`;
    this.gTile = T;
  }

  _buildSelection() {
    const f = this.selEl = this._div('cd-sel');
    f.setAttribute('aria-hidden', 'true');
    f.innerHTML = '<svg><rect class="cd-out" pathLength="1"/></svg>'
      + Array.from({ length: 8 }, (_, i) => `<i class="cd-t" style="--i:${i}"></i>`).join('')
      + Array.from({ length: 8 }, (_, i) => `<i class="cd-h" style="--i:${i}"></i>`).join('')
      + '<i class="cd-pv" style="--i:4"></i><div class="cd-tag"><b></b><span></span></div><div class="cd-size"></div>';
    this.outEl = f.querySelector('.cd-out');
    this.hEls = [...f.querySelectorAll('.cd-h')]; this.tEls = [...f.querySelectorAll('.cd-t')];
    this.pvEl = f.querySelector('.cd-pv'); this.tagB = f.querySelector('.cd-tag b'); this.tagS = f.querySelector('.cd-tag span');
    this.sizeEl = f.querySelector('.cd-size');
    this.el.appendChild(f);
  }

  /* ---------- input ---------- */
  _bind() {
    this._listeners = [];
    const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); this._listeners.push([t, ev, fn, opt]); };
    const el = this.el;
    const pos = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    this.look = [0, 0]; this.lookT = [0, 0];
    // the whole canvas leans away from the cursor, wherever it is on the page (also over the copy)
    on(window, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      if (e.clientY < r.top - 200 || e.clientY > r.bottom + 200) { this.lookT = [0, 0]; return; }
      this.lookT = [clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1)];
    }, { passive: true });
    // scrolling pushes the canvas along and moves the layers at different speeds
    this.scrollY = window.scrollY;
    on(window, 'scroll', () => {
      const y = window.scrollY, dy = y - this.scrollY; this.scrollY = y;
      if (!this.reduced) this.throw[1] = clamp(this.throw[1] + dy * this.o.scrollPush * 6, -900, 900);
    }, { passive: true });

    on(el, 'pointermove', (e) => {
      if (e.pointerType === 'mouse' || this.drag) this.ptr = pos(e);
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      const [x, y] = pos(e), now = performance.now(), dt = Math.max(1, now - d.t);
      const dx = x - d.x, dy = y - d.y;
      if (d.card >= 0) { const c = this.cards[d.card]; c.x += dx; c.y += dy; }
      else { this.cam[0] -= dx; this.cam[1] -= dy; }
      d.vx = d.vx * 0.6 + (dx / dt * 1000) * 0.4; d.vy = d.vy * 0.6 + (dy / dt * 1000) * 0.4;
      d.x = x; d.y = y; d.t = now; d.dist += Math.hypot(dx, dy);
    });
    on(el, 'pointerleave', () => { if (!this.drag) this.ptr = null; });
    on(el, 'pointerdown', (e) => {
      if (e.button > 0) return;
      const [x, y] = pos(e), hit = this._pick(x, y), mode = this.o.drag;
      if (mode === 'none' || (mode === 'cards' && hit < 0)) { this._down = { hit, x, y, t0: performance.now() }; return; }
      this.drag = { id: e.pointerId, x, y, t: performance.now(), vx: 0, vy: 0, dist: 0, hit, card: mode === 'cards' ? hit : -1, t0: performance.now() };
      if (mode === 'cards') { const c = this.cards[hit]; c.vx = c.vy = 0; c.front = ++this.front; c.keep = 0; }
      else this.throw = [0, 0];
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
      const sp = Math.hypot(d.vx, d.vy), cap = 2000, k = sp > cap ? cap / sp : 1;
      const fresh = performance.now() - d.t < 90;
      if (d.card >= 0) { const c = this.cards[d.card]; c.vx = fresh ? d.vx * k : 0; c.vy = fresh ? d.vy * k : 0; }
      else if (fresh) this.throw = [-d.vx * k, -d.vy * k];
      if (e.pointerType !== 'mouse') { this.ptr = null; this._hold = performance.now() + 900; }
      if (e.type === 'pointerup' && d.dist < 6 && performance.now() - d.t0 < 450) click(d.hit);
    };
    on(el, 'pointerup', end); on(el, 'pointercancel', end);

    this.ro = new ResizeObserver(() => this._layout()); this.ro.observe(el);
    this.io = new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; }); this.io.observe(el);
    // theme switches change the text colour: rebuild the grid and the tag colours
    this.mo = new MutationObserver(() => requestAnimationFrame(() => { this._gridTile(); this._selKey = null; }));
    this.mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
    on(document, 'visibilitychange', () => { this.last = performance.now(); });
  }

  // top-most card under a point, or -1
  _pick(x, y) {
    let best = -1, bz = -1;
    for (let k = 0; k < this.cards.length; k++) {
      const c = this.cards[k];
      if (!c.vis || c.wv < 0.5) continue;
      const a = -c.sr * Math.PI / 180, dx = x - c.sx, dy = y - c.sy;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) <= c.sw * c.ss / 2 && Math.abs(ly) <= c.sh * c.ss / 2 && c.zs > bz) { bz = c.zs; best = k; }
    }
    return best;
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

    // drift: a slowly wandering direction; hovering a thumb slows it right down
    const hovering = this.hot >= 0 && !this.drag;
    this.hoverK += ((hovering ? o.hoverSpeed : 1) - this.hoverK) * e(4);
    const panning = this.drag && this.drag.card < 0;
    if (moving && !panning) {
      const t = this.t, ang = 0.6 + o.wander * (1.5 * Math.sin(t * 0.045) + 1.1 * Math.sin(t * 0.021 + 1.7) + 0.5 * Math.sin(t * 0.11 + 0.4));
      const sp = o.speed * this.hoverK;
      this.cam[0] += (Math.cos(ang) * sp + this.throw[0]) * dt;
      this.cam[1] += (Math.sin(ang) * sp * 0.7 + this.throw[1]) * dt;
    } else if (!panning) { this.cam[0] += this.throw[0] * dt; this.cam[1] += this.throw[1] * dt; }
    const f = Math.exp(-o.throwFriction * dt); this.throw[0] *= f; this.throw[1] *= f;

    if (this.gTile) this.gridEl.style.backgroundPosition = o.gridMoves ? `${(-mod(this.cam[0], this.gTile)).toFixed(1)}px ${(-mod(this.cam[1], this.gTile)).toFixed(1)}px` : '0px 0px';

    // cursor parallax: the layers lean away from the cursor, deeper ones less
    const look = moving ? this.lookT : [0, 0];
    this.look[0] += (look[0] - this.look[0]) * e(3); this.look[1] += (look[1] - this.look[1]) * e(3);
    const scrollOff = moving ? -this.scrollY * o.scrollParallax : 0;

    // which thumb is under the pointer
    const want = this.drag ? this.drag.hit : this.ptr ? this._pick(this.ptr[0], this.ptr[1]) : (this._hold && now < this._hold ? this.sel : -1);
    this.hot = want;

    const m = this.margin, intro = o.intro && !this.reduced, age = (now - this.born) / 1000;
    const P = this.ptr, R = 260, fr = Math.exp(-o.throwFriction * 1.3 * dt);
    for (let k = 0; k < this.cards.length; k++) {
      const c = this.cards[k];
      c.hov += ((k === want ? 1 : 0) - c.hov) * e(9);
      // a thrown thumb glides on and settles
      if (c.vx || c.vy) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= fr; c.vy *= fr; if (Math.abs(c.vx) + Math.abs(c.vy) < 2) c.vx = c.vy = 0; }
      const fl = moving ? o.float : 0, t = this.t * c.fq + c.ph;
      const dep = c.depth * c.depth;
      let x = mod(c.x - this.cam[0] * c.depth, this.TW) - m + Math.sin(t) * 7 * fl - this.look[0] * o.mouseParallax * dep;
      let y = mod(c.y - this.cam[1] * c.depth + scrollOff * (c.depth - 0.6), this.TH) - m + Math.cos(t * 0.8) * 6 * fl - this.look[1] * o.mouseParallax * 0.7 * dep;
      // magnetic: thumbs near the cursor lean towards it
      let mx = 0, my = 0;
      if (P && moving && o.magnet && k !== want && !this.drag) {
        const dx = P[0] - x, dy = P[1] - y, d = Math.hypot(dx, dy);
        if (d < R && d > 1) { const p = o.magnet * 22 * Math.pow(1 - d / R, 2); mx = dx / d * p; my = dy / d * p; }
      }
      c.mx = (c.mx || 0) + (mx - (c.mx || 0)) * e(6); c.my = (c.my || 0) + (my - (c.my || 0)) * e(6);
      x += c.mx; y += c.my;
      // wrapped to the far side: don't let a selection glide across the screen
      if (Math.abs(x - c.sx) > this.w * 0.5 || Math.abs(y - c.sy) > this.h * 0.5) c.jump = now;
      const ar = this.aspect.get(c.it.src) || 0.72;
      const w = c.width * (0.92 + 0.08 * c.depth), hgt = w * clamp(ar, 0.5, 1.4);
      const r = c.rot * (1 - c.hov * 0.7) + Math.sin(t * 0.7) * 0.8 * fl * (1 - c.hov);
      // hover: blow up and tilt in perspective towards the cursor; dragging tilts with the motion
      let tx = 0, ty = 0;
      const dragging = this.drag && this.drag.card === k;
      if (dragging) { ty = clamp(this.drag.vx / 90, -1, 1) * o.tilt; tx = clamp(-this.drag.vy / 90, -1, 1) * o.tilt; }
      else if (k === want && P) {
        const a = -c.sr * Math.PI / 180, dx = P[0] - c.sx, dy = P[1] - c.sy;
        const lx = (dx * Math.cos(a) - dy * Math.sin(a)) / (w / 2), ly = (dx * Math.sin(a) + dy * Math.cos(a)) / (hgt / 2);
        ty = clamp(lx, -1, 1) * o.tilt; tx = clamp(-ly, -1, 1) * o.tilt;
        c.gx = clamp(lx, -1, 1); c.gy = clamp(ly, -1, 1);
      }
      c.tx = (c.tx || 0) + (tx - (c.tx || 0)) * e(10); c.ty = (c.ty || 0) + (ty - (c.ty || 0)) * e(10);
      // thinning: a card fades and sinks a little as it drifts into the quiet side
      let wv = 1;
      if (o.thin > 0) {
        const a = o.thinFrom * this.w, b = Math.max(a + 1, o.thinTo * this.w), u = clamp((x - a) / (b - a), 0, 1);
        const dens = 1 - clamp(o.thin, 0, 1) * (1 - u * u * (3 - 2 * u));
        wv = clamp((dens - c.keep) / 0.2, 0, 1);
      }
      if (c.hov > 0.01 || dragging) wv = Math.max(wv, c.wv);
      c.wv = c.wvSet ? c.wv + (wv - c.wv) * e(5) : wv; c.wvSet = true;
      let s = (1 + c.hov * (o.hoverScale - 1)) * (0.92 + 0.08 * c.wv), op = c.wv;
      if (intro) { const p = (age - c.delay) / 0.7; s *= 0.86 + 0.14 * outBack(p); op *= outCubic(p * 1.4); }
      c.sx = x; c.sy = y; c.sw = w; c.sh = hgt; c.sr = r; c.ss = s;
      c.vis = x > -w && x < this.w + w && y > -hgt && y < this.h + hgt && op > 0.05;
      if (!c.vis && c.hidden) continue;
      c.hidden = !c.vis;
      const st = c.el.style;
      c.tf = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - hgt / 2).toFixed(1)}px,0) perspective(${o.perspective}px) rotateX(${c.tx.toFixed(2)}deg) rotateY(${c.ty.toFixed(2)}deg) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
      st.width = w.toFixed(1) + 'px'; st.height = hgt.toFixed(1) + 'px';
      st.transform = c.tf;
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

  _selection(now, want) {
    const f = this.selEl, o = this.o;
    if (want >= 0 && want !== this.sel) {
      const prev = this.sel >= 0 ? this.cards[this.sel] : null;
      this.from = prev && f.classList.contains('on') && !(prev.jump > now - 400) ? { ...this.selBox, t0: now } : null;
      this.sel = want; this._selKey = null;
      if (!this.from) { f.classList.remove('form'); void f.offsetWidth; f.classList.add('form'); }
    }
    const on = want >= 0;
    f.classList.toggle('on', on);
    if (this.sel < 0) return;
    const c = this.cards[this.sel];
    if (!on && !c.vis) return;

    // frame box: the thumb's own box and transform, so it blows up and tilts with the thumb
    let b = { x: c.sx, y: c.sy, w: c.sw, h: c.sh, r: c.sr, tx: c.tx || 0, ty: c.ty || 0, s: c.ss };
    if (this.from) {
      const F = this.from, k = outCubic((now - F.t0) / 320), L = (key) => F[key] + (b[key] - F[key]) * k;
      b = { x: L('x'), y: L('y'), w: L('w'), h: L('h'), r: L('r'), tx: L('tx'), ty: L('ty'), s: L('s') };
      if (k >= 1) this.from = null;
    }
    this.selBox = b;
    f.style.width = b.w.toFixed(1) + 'px'; f.style.height = b.h.toFixed(1) + 'px';
    f.style.transform = `translate3d(${(b.x - b.w / 2).toFixed(1)}px,${(b.y - b.h / 2).toFixed(1)}px,0) perspective(${o.perspective}px) rotateX(${b.tx.toFixed(2)}deg) rotateY(${b.ty.toFixed(2)}deg) rotate(${b.r.toFixed(2)}deg) scale(${b.s.toFixed(4)})`;
    f.style.zIndex = 500000;

    const rr = Math.min(o.radius, b.w / 2, b.h / 2);
    const key = [this.sel, Math.round(b.w), Math.round(b.h), o.handles, o.tangents, o.pivot, o.showFile, o.showSize, this.light].join();
    if (key === this._selKey) return;
    this._selKey = key;
    const ol = this.outEl;
    ol.setAttribute('x', '0'); ol.setAttribute('y', '0'); ol.setAttribute('width', b.w.toFixed(1)); ol.setAttribute('height', b.h.toFixed(1));
    ol.setAttribute('rx', rr.toFixed(1));

    // anchors: where the corner curves start and end (a rounded rectangle's real path nodes),
    // or the classic 8 box handles
    const W = b.w, H = b.h, rd = o.handles === 'box' || rr < 3 ? 0 : rr;
    const P = rd
      ? [[rd, 0], [W - rd, 0], [W, rd], [W, H - rd], [W - rd, H], [rd, H], [0, H - rd], [0, rd]]
      : [[0, 0], [W / 2, 0], [W, 0], [W, H / 2], [W, H], [W / 2, H], [0, H], [0, H / 2]];
    // tangent handles point along the edge into the corner (rounded) or along the edge (box sides)
    const T = rd
      ? [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 0], [-1, 0], [0, 1], [0, -1]]
      : [null, [1, 0], null, [0, 1], null, [-1, 0], null, [0, -1]];
    const tl = clamp(Math.min(W, H) * 0.16, 12, 30);
    this.hEls.forEach((h, i) => { h.style.left = P[i][0].toFixed(1) + 'px'; h.style.top = P[i][1].toFixed(1) + 'px'; });
    this.tEls.forEach((t, i) => {
      const d = T[i], show = o.tangents && d;
      t.style.display = show ? '' : 'none';
      if (!show) return;
      const len = rd ? Math.max(tl, rd * 0.9) : tl;
      const a = Math.atan2(d[1], d[0]) * 180 / Math.PI;
      t.style.left = P[i][0].toFixed(1) + 'px'; t.style.top = P[i][1].toFixed(1) + 'px';
      t.style.width = len.toFixed(1) + 'px'; t.style.setProperty('--a', a + 'deg'); t.style.transform = `rotate(${a}deg)`;
    });
    this.pvEl.style.display = o.pivot ? '' : 'none';

    // tag colours: white or ink on the badge; the file name darkens a bright colour on a light ground
    const it = c.it, col = it.color, bright = luma(col) > 0.45;
    f.style.setProperty('--c', col);
    f.style.setProperty('--cd-on', bright ? '#151515' : '#fff');
    f.style.setProperty('--cd-file', this.light && bright ? `color-mix(in srgb, ${col} 45%, ${this.ink})` : col);
    f.classList.toggle('halo', this.light && bright);
    this.tagB.textContent = it.label || '';
    this.tagS.textContent = o.showFile ? (it.file || it.title || '') : '';
    this.sizeEl.style.display = o.showSize ? '' : 'none';
    if (o.showSize) this.sizeEl.textContent = `${Math.round(c.sw)} × ${Math.round(c.sh)}`;
  }
}
