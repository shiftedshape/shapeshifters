/*!
 * Shift Reel v1.1 — WebGL lens carousel
 * Shapeshifters · shapeshifters.supply
 *
 * A slowly rotating strip of thumbnails, rendered in one fragment shader.
 * Hover wakes the lens: edges magnify, bend and blur, a liquid ripple follows
 * the cursor. Drag to throw it; the strip waves and motion-blurs with speed.
 * Horizontal or vertical, 1–3 lanes, zero dependencies, WebGL2.
 *
 * v1.2: tags restyled as a badge + file name ([TEXTURES] grain-orbs.jpg), `labelSize`, colours per
 * item, round or box anchors, bezier `tangents` and a `pivot` are optional.
 * v1.1: `flow` keeps a slow travelling wave going at rest (as if it was just thrown), and
 * `selection` puts a design-tool selection frame on the hovered card (Selection Stage style):
 * the outline, anchors and bezier handles follow the card through the wave, lens and ripple,
 * with a label tag (`labels`, or an item's own `label`) and a W × H size tag.
 */

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform vec2  uRes;
uniform float uDpr, uTime, uScroll, uVel, uAct, uMouseOn, uVertical;
uniform vec2  uMouse, uCard, uGrid, uPad;
uniform float uGap, uRadius, uCount, uLanes, uAlternate, uTexPerPx, uMaxLod;
uniform float uLens, uBend, uTwist, uBlur, uMotionBlur, uRipple, uDim, uFade, uLaneOffset, uFlow, uFlowPhase;
out vec4 outColor;

float sdRoundBox(vec2 p, vec2 b, float r){
  r = min(r, min(b.x, b.y));
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec3 sampleCell(float img, vec2 uv, float lod, vec2 spread){
  vec2 cell = vec2(mod(img, uGrid.x), floor(img / uGrid.x));
  vec2 inner = 1.0 - 2.0 * uPad;
  vec2 lo = -uPad / inner + 0.004, hi = 1.0 + uPad / inner - 0.004;
  vec3 acc = textureLod(uAtlas, (cell + uPad + clamp(uv, lo, hi) * inner) / uGrid, lod).rgb * 2.0;
  // 8-tap ring, rotated per pixel to break up mip blockiness
  float a0 = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 0.785;
  for (int i = 0; i < 8; i++) {
    float a = a0 + float(i) * 0.785398;
    float rr = (i % 2 == 0) ? 1.0 : 0.6;
    acc += textureLod(uAtlas, (cell + uPad + clamp(uv + vec2(cos(a), sin(a)) * spread * rr, lo, hi) * inner) / uGrid, lod).rgb;
  }
  return acc / 10.0;
}

void main(){
  vec2 c = gl_FragCoord.xy / uDpr - 0.5 * uRes;          // css px, centred, y up
  bool vert = uVertical > 0.5;
  vec2 p = vert ? vec2(-c.y, c.x) : c;                     // (main, cross)
  float L = 0.5 * (vert ? uRes.y : uRes.x);
  float nx = p.x / L;
  float an = clamp(abs(nx), 0.0, 1.0);

  // liquid ripple around the cursor
  vec2 dm = p - uMouse;
  float r = length(dm);
  float rw = exp(-r * r / 45000.0) * uMouseOn;
  vec2 rd = r > 0.001 ? dm / r : vec2(0.0);
  p += rd * sin(r * 0.05 - uTime * 3.2) * 11.0 * uRipple * rw;

  // lens: magnify toward the edges
  float mag = 1.0 + uLens * uAct * an * an * (0.55 + 0.45 * an);
  vec2 s = p / mag;

  // velocity wave + twist, plus the idle flow: a slow wave that travels along the strip
  float ph = nx * 3.4 - uFlowPhase;
  s.y += uVel * uBend * (L * 0.16 * nx * an + 26.0 * sin(nx * 4.2 + uTime * 0.8)) + uFlow * 30.0 * sin(ph);
  s.x += (uVel * uTwist * nx * 0.32 + uFlow * uTwist * 0.07 * cos(ph)) * s.y;

  // lanes
  float cm = vert ? uCard.y : uCard.x;
  float cc = vert ? uCard.x : uCard.y;
  float crossPitch = cc + uGap;
  float lane = clamp(floor(s.y / crossPitch + 0.5 * uLanes), 0.0, uLanes - 1.0);
  float laneY = (lane - 0.5 * (uLanes - 1.0)) * crossPitch;
  if (vert) lane = uLanes - 1.0 - lane;                    // left-to-right lane order
  float dirL = (uAlternate > 0.5 && mod(lane, 2.0) > 0.5) ? -1.0 : 1.0;
  float P = cm + uGap;
  float X = s.x + uScroll * dirL + lane * P * uLaneOffset;
  float idx = floor(X / P + 0.5);
  vec2 lp = vec2(X - idx * P, s.y - laneY);
  float img = mod(idx + lane * 5.0, uCount);

  // blur radius in card px: lens edges + motion
  float b = uBlur * uAct * an * an * 22.0 + abs(uVel) * uMotionBlur * 16.0 * (0.35 + an);
  float aa = 0.75 / mag;
  float d = sdRoundBox(lp, vec2(cm, cc) * 0.5, uRadius);
  float alpha = 1.0 - smoothstep(-aa - 0.5 * b, aa + 0.5 * b, d);
  alpha *= smoothstep(0.0, max(uFade, 0.001), 1.0 - an);
  float crossEdge = 0.5 * (vert ? uRes.x : uRes.y) - abs(vert ? c.x : c.y);
  alpha *= smoothstep(0.0, 28.0, crossEdge);               // soft side edge when the lens bulges
  if (alpha <= 0.002) { outColor = vec4(0.0); return; }

  vec2 il = vert ? vec2(lp.y, -lp.x) : lp;                 // image-local, y up
  vec2 uv = vec2(il.x / uCard.x + 0.5, 0.5 - il.y / uCard.y);
  float lod = clamp(log2(max(uTexPerPx / (mag * uDpr) + b * uTexPerPx * 0.5, 1.0)), 0.0, uMaxLod);
  vec3 col = sampleCell(img, uv, lod, vec2(b * 0.3) / uCard);
  alpha *= 1.0 - uDim * clamp(b / 24.0, 0.0, 1.0);
  outColor = vec4(col * alpha, alpha);
}`;

export const SHIFT_REEL_DEFAULTS = {
  images: [],            // urls, <img>/<canvas> elements, or { src, title }
  direction: 'horizontal', // 'horizontal' | 'vertical'
  cardWidth: 180,        // css px
  cardHeight: 240,
  gap: 22,
  radius: 14,
  lanes: 1,              // 1–3
  alternate: true,       // odd lanes run the other way
  laneOffset: 0.5,       // stagger between lanes, in cards
  speed: 26,             // px / second, negative reverses
  hoverSpeed: 0.35,      // speed multiplier while hovered
  friction: 2.4,         // how fast a throw settles back to `speed`
  idleEffect: 0.12,      // 0 = flat at rest, 1 = full lens at rest
  lens: 0.85,            // edge magnification on hover
  bend: 1,               // wave on velocity
  twist: 1,              // shear on velocity
  blur: 1,               // edge blur on hover
  motionBlur: 1,         // blur on velocity
  ripple: 1,             // liquid ripple under the cursor
  dim: 0.35,             // fade blurred cards toward the background
  flow: 0,               // idle wave at rest, 0 = flat, 1 = about 30px of wave (like a gentle throw)
  flowSpeed: 1,          // how fast the idle wave travels
  fade: null,            // edge fade (0–1 of half length); null = auto
  draggable: true,
  wheel: false,          // horizontal trackpad / shift+wheel scrolls the reel
  maxDpr: 2,
  placeholder: '#1d1d1d',
  onActiveChange: null,  // (index, item) => void
  // selection frame on the hovered card (Selection Stage style)
  selection: false,
  selectionColor: '#9B6BFF', // frame, anchors and badge; an item's own `color` wins
  selectionText: '',     // badge text colour, '' = white or black to suit the colour
  selectionHalo: 'rgba(0,0,0,0.16)', // soft under-stroke so the frame reads on light backgrounds; '' = off
  handles: 'round',      // 'round' = white round anchors where the corners curve; 'box' = 8 square handles
  tangents: false,       // bezier tangent handles with solid dots on the anchors
  pivot: true,           // white centre point
  handleLength: 26,      // css px, bezier handles (shortened on small cards)
  labels: [],            // badge text per card, repeats in order; an item's own `label` wins
  labelSize: 13,         // css px of the badge text
  uppercase: true,
  showTitle: true,       // file name (item.file) or title next to the badge
  showSize: false,       // W × H tag under the frame
  linkOnClick: false,    // a click (not a drag) on a card opens its `href`
  onCardClick: null,     // (index, item) => void
};

const SR_CSS = `
.sr-sel{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .32s ease;z-index:2}
.sr-sel.on{opacity:1;transition-duration:.16s}
.sr-sel svg.sr-svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.sr-halo{fill:none;stroke:var(--sr-halo);stroke-width:4;stroke-linejoin:round}
.sr-path{fill:none;stroke:var(--sr-sel);stroke-width:1.75;stroke-linejoin:round}
.sr-tan{stroke:var(--sr-sel);stroke-width:1.2}
.sr-ctl{fill:var(--sr-sel)}
.sr-anc{fill:#fff;stroke:var(--sr-sel);stroke-width:2}
.sr-sel.box .sr-anc{stroke-width:1.5}
.sr-pv{fill:#fff;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))}
.sr-tag,.sr-size{position:absolute;left:0;top:0;transform-origin:0 0;white-space:nowrap;will-change:transform}
.sr-tag{display:flex;gap:.85em;align-items:center;color:var(--sr-file,var(--sr-sel));font:500 calc(var(--sr-ls,13px)*1.08)/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.01em}
.sr-tag b{background:var(--sr-sel);color:var(--sr-text);font:700 var(--sr-ls,13px)/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.07em;padding:.6em .7em .52em;border-radius:.42em}
.sr-sel.upper .sr-tag b{text-transform:uppercase}
.sr-tag b:empty,.sr-tag i:empty{display:none}
.sr-tag i{font-style:normal}
.sr-size{background:var(--sr-sel);color:var(--sr-text);font:500 10px/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;padding:4px 6px;border-radius:4px}
.sr-size.off{display:none}`;
const srLuma = (hex) => {
  const m = String(hex).trim().match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i);
  if (!m) return 0.3;
  let h = m[1]; if (h.length === 3) h = h.replace(/./g, (x) => x + x);
  const c = [0, 2, 4].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

const UNIFORMS = ['uFlow','uFlowPhase','uAtlas','uRes','uDpr','uTime','uScroll','uVel','uAct','uMouseOn','uVertical','uMouse','uCard','uGrid','uPad','uGap','uRadius','uCount','uLanes','uAlternate','uTexPerPx','uMaxLod','uLens','uBend','uTwist','uBlur','uMotionBlur','uRipple','uDim','uFade','uLaneOffset'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const outCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const outBack = (t) => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export default class ShiftReel {
  constructor(container, options = {}) {
    this.el = container;
    this.o = { ...SHIFT_REEL_DEFAULTS, ...options };
    this.scroll = 0; this.vel = this.o.speed; this.wave = 0;
    this.hover = 0; this.hoverTarget = 0; this.dragging = false;
    this.mouse = [0, 0]; this.mouseTarget = [0, 0];
    this.time = 0; this.flowPhase = 0; this.active = -1; this.running = true; this.visible = true;
    this.sel = null; this.selOn = false; this.pointerIn = false;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    const cv = this.canvas = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    Object.assign(cv.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', touchAction: 'pan-y', userSelect: 'none', webkitUserSelect: 'none' });
    container.appendChild(cv);

    const gl = this.gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { this._fallback(); return; }
    this._initGL();
    this._initSelection();
    this._bind();
    this.setImages(this.o.images);
    this._resize();
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._frame);
  }

  /* ---------- public API ---------- */
  setOptions(next) {
    const prev = this.o;
    this.o = { ...prev, ...next };
    if (!this.gl) return;
    const aspectChanged = Math.abs(prev.cardWidth / prev.cardHeight - this.o.cardWidth / this.o.cardHeight) > 0.001
      || Math.max(this.o.cardWidth, this.o.cardHeight) > this._texBase / Math.min(devicePixelRatio || 1, this.o.maxDpr) * 1.15;
    if (next.images) this.setImages(next.images);
    else if (aspectChanged) this._buildAtlas();
    this._styleSelection();
    this._updateCursor();
  }
  setImages(list) {
    this.items = (list || []).map((it) => {
      if (typeof it === 'string') return { src: it, title: '' };
      if (it instanceof HTMLImageElement || it instanceof HTMLCanvasElement || (typeof ImageBitmap !== 'undefined' && it instanceof ImageBitmap)) return { el: it, title: it.title || it.alt || '' };
      return { ...it };
    });
    if (!this.items.length) this.items = [{ title: '' }];
    for (const it of this.items) {
      if (!it.el && it.src) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        img.onload = () => { it.ready = true; this._buildAtlas(); };
        img.onerror = () => console.warn('[ShiftReel] could not load', it.src);
        img.src = it.src;
        it.el = img;
      } else if (it.el) it.ready = !(it.el instanceof HTMLImageElement) || it.el.complete;
    }
    this.active = -1;
    this._buildAtlas();
  }
  play() { this.running = true; }
  pause() { this.running = false; }
  get activeIndex() { return this.active; }
  /** index of the card under the selection frame, or -1 */
  get selectedIndex() { return this.sel && this.selOn ? this.sel.img : -1; }
  destroy() {
    cancelAnimationFrame(this._raf);
    this._ro && this._ro.disconnect();
    this._io && this._io.disconnect();
    document.removeEventListener('visibilitychange', this._vis);
    const cv = this.canvas;
    for (const [t, f] of this._handlers || []) cv.removeEventListener(t, f);
    if (this.gl) { this.gl.deleteTexture(this.tex); this.gl.deleteProgram(this.prog); this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    cv.remove();
    this.selEl && this.selEl.remove();
  }

  /* ---------- GL ---------- */
  _initGL() {
    const gl = this.gl;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('[ShiftReel] ' + gl.getShaderInfoLog(s));
      return s;
    };
    const p = this.prog = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('[ShiftReel] ' + gl.getProgramInfoLog(p));
    gl.useProgram(p);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of UNIFORMS) this.u[n] = gl.getUniformLocation(p, n);
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.u.uAtlas, 0);
    this.maxTex = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 4096);
    this.atlas = document.createElement('canvas');
  }

  _buildAtlas() {
    if (!this.gl) return;
    const o = this.o, n = this.items.length;
    const dpr = Math.min(devicePixelRatio || 1, o.maxDpr);
    // texture size of one card's long side: enough for the card at full dpr
    let base = this._texBase = clamp(Math.ceil(Math.max(o.cardWidth, o.cardHeight) * dpr / 64) * 64, 256, 1024);
    const ar = o.cardWidth / o.cardHeight;
    let iw = ar >= 1 ? base : Math.round(base * ar), ih = ar >= 1 ? Math.round(base / ar) : base;
    let pad = Math.round(base * 0.14);
    let cw = iw + pad * 2, ch = ih + pad * 2;
    const cols = Math.max(1, Math.ceil(Math.sqrt(n * ch / cw))), rows = Math.ceil(n / cols);
    const k = Math.min(1, this.maxTex / (cols * cw), this.maxTex / (rows * ch));
    if (k < 1) { iw = Math.floor(iw * k); ih = Math.floor(ih * k); pad = Math.floor(pad * k); cw = iw + pad * 2; ch = ih + pad * 2; }

    const a = this.atlas;
    a.width = cols * cw; a.height = rows * ch;
    const ctx = a.getContext('2d');
    ctx.fillStyle = o.placeholder;
    ctx.fillRect(0, 0, a.width, a.height);
    this.items.forEach((it, i) => {
      const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
      const el = it.el;
      const w = el && (el.naturalWidth || el.width), h = el && (el.naturalHeight || el.height);
      if (!el || !w || !h || it.ready === false) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
      const cover = (bw, bh) => { const s = Math.max(bw / w, bh / h); return [w * s, h * s]; };
      const [w1, h1] = cover(cw, ch);           // fills the gutter so blur has real pixels
      ctx.drawImage(el, x + (cw - w1) / 2, y + (ch - h1) / 2, w1, h1);
      const [w2, h2] = cover(iw, ih);           // exact crop for the visible card
      ctx.drawImage(el, x + (cw - w2) / 2, y + (ch - h2) / 2, w2, h2);
      ctx.restore();
    });

    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a);
      gl.generateMipmap(gl.TEXTURE_2D);
    } catch (e) { console.warn('[ShiftReel] atlas upload failed (cross-origin image without CORS?)', e); }
    this.layout = { cols, rows, padX: pad / cw, padY: pad / ch, texPerPx: iw / o.cardWidth, maxLod: Math.max(1, Math.log2(pad) - 0.5) };
  }

  _resize = () => {
    const r = this.el.getBoundingClientRect();
    const dpr = this.dpr = Math.min(devicePixelRatio || 1, this.o.maxDpr);
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  };

  /* ---------- input ---------- */
  _bind() {
    const cv = this.canvas, h = this._handlers = [];
    const on = (t, f, opt) => { cv.addEventListener(t, f, opt); h.push([t, f]); };
    const local = (e) => {
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      return this.o.direction === 'vertical' ? [y, x] : [x, -y];   // (main, cross)
    };
    on('pointerenter', (e) => { if (e.pointerType === 'mouse') { this.hoverTarget = 1; this.pointerIn = true; } });
    on('pointerleave', (e) => { this.pointerIn = false; if (!this.dragging) this.hoverTarget = 0; });
    on('pointermove', (e) => {
      this.mouseTarget = local(e);
      if (e.pointerType === 'mouse') { this.hoverTarget = 1; this.pointerIn = true; }
      if (!this.dragging) return;
      const now = performance.now(), dt = Math.max(1, now - this._lastMove) / 1000;
      const m = local(e)[0], dm = m - this._lastMain;
      this.scroll -= dm;
      this.vel += (-dm / dt - this.vel) * 0.4;
      this._lastMain = m; this._lastMove = now;
    });
    on('pointerdown', (e) => {
      if (!this.o.draggable || e.button > 0) return;
      this.dragging = true; this.hoverTarget = 1;
      this.mouseTarget = local(e); this.mouse = [...this.mouseTarget];
      this._down = { x: e.clientX, y: e.clientY, t: performance.now(), hit: this._pick(this.mouseTarget) };
      this._lastMain = this.mouseTarget[0]; this._lastMove = performance.now();
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = 'grabbing';
    });
    const end = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (performance.now() - this._lastMove > 80) this.vel *= 0.2;   // held still before release
      this.vel = clamp(this.vel, -6000, 6000);
      if (e.pointerType !== 'mouse' || e.type === 'pointercancel') { this.hoverTarget = 0; this.pointerIn = false; this._selHold = performance.now() + 900; }
      this._updateCursor();
      // a click, not a drag: open the card
      const d = this._down; this._down = null;
      if (d && e.type === 'pointerup' && d.hit && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6 && performance.now() - d.t < 450) {
        this.vel = this.o.speed;
        const it = this.items[d.hit.img];
        if (this.o.onCardClick) this.o.onCardClick(d.hit.img, it);
        else if (this.o.linkOnClick && it && it.href) location.href = it.href;
      }
    };
    on('pointerup', end); on('pointercancel', end);
    on('wheel', (e) => {
      if (!this.o.wheel) return;
      const vertical = this.o.direction === 'vertical';
      const d = vertical ? e.deltaY : (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0));
      if (!d) return;
      e.preventDefault();
      this.scroll += d; this.vel += d * 6;
    }, { passive: false });

    this._ro = new ResizeObserver(this._resize); this._ro.observe(this.el);
    this._io = new IntersectionObserver((en) => { this.visible = en[0].isIntersecting; }); this._io.observe(this.el);
    this._vis = () => { this._last = performance.now(); };
    document.addEventListener('visibilitychange', this._vis);
    this._updateCursor();
  }
  _updateCursor() { this.canvas.style.cursor = this.o.draggable ? 'grab' : (this.o.linkOnClick || this.o.onCardClick) && this.sel && this.selOn ? 'pointer' : 'default'; }

  /* ---------- loop ---------- */
  _frame = (now) => {
    this._raf = requestAnimationFrame(this._frame);
    const dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;
    if (!this.running || !this.visible || document.hidden) return;
    const o = this.o, e = (rate) => 1 - Math.exp(-dt * rate);
    this.time += dt;

    this.hover += (this.hoverTarget - this.hover) * e(4);
    this.mouse[0] += (this.mouseTarget[0] - this.mouse[0]) * e(10);
    this.mouse[1] += (this.mouseTarget[1] - this.mouse[1]) * e(10);
    const auto = (this.reduced ? 0 : o.speed) * (1 + (o.hoverSpeed - 1) * this.hover);
    if (!this.dragging) {
      this.vel += (auto - this.vel) * e(o.friction);
      this.scroll += this.vel * dt;
    } else if (now - this._lastMove > 60) this.vel *= Math.exp(-dt * 10);
    const nv = clamp(this.vel / 1600, -1, 1) * (this.reduced ? 0.3 : 1);
    this.wave += (nv - this.wave) * e(6);
    this.flowPhase += dt * 0.9 * o.flowSpeed;
    const act = clamp(o.idleEffect + (1 - o.idleEffect) * Math.max(this.hover, this.dragging ? 1 : 0), 0, 1);

    this._emitActive();
    this._draw(act);
    if (o.selection) this._updateSelection(now);
  };

  _emitActive() {
    const o = this.o, n = this.items.length;
    const vert = o.direction === 'vertical';
    const P = (vert ? o.cardHeight : o.cardWidth) + o.gap;
    const lanes = clamp(Math.round(o.lanes), 1, 3);
    const lane = Math.floor((lanes - 1) / 2);
    const dir = o.alternate && lane % 2 ? -1 : 1;
    const idx = Math.floor((this.scroll * dir + lane * P * o.laneOffset) / P + 0.5);
    const a = (((idx + lane * 5) % n) + n) % n;
    if (a !== this.active) { this.active = a; o.onActiveChange && o.onActiveChange(a, this.items[a]); }
  }

  _draw(act) {
    const gl = this.gl, u = this.u, o = this.o, Lo = this.layout;
    if (!Lo) return;
    const vert = o.direction === 'vertical';
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uRes, this.w, this.h);
    gl.uniform1f(u.uDpr, this.dpr);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uScroll, this.scroll);
    gl.uniform1f(u.uVel, this.wave);
    gl.uniform1f(u.uAct, act);
    gl.uniform1f(u.uMouseOn, this.hover * act);
    gl.uniform2f(u.uMouse, this.mouse[0], this.mouse[1]);
    gl.uniform1f(u.uVertical, vert ? 1 : 0);
    gl.uniform2f(u.uCard, o.cardWidth, o.cardHeight);
    gl.uniform2f(u.uGrid, Lo.cols, Lo.rows);
    gl.uniform2f(u.uPad, Lo.padX, Lo.padY);
    gl.uniform1f(u.uGap, o.gap);
    gl.uniform1f(u.uRadius, o.radius);
    gl.uniform1f(u.uCount, this.items.length);
    gl.uniform1f(u.uLanes, clamp(Math.round(o.lanes), 1, 3));
    gl.uniform1f(u.uAlternate, o.alternate ? 1 : 0);
    gl.uniform1f(u.uLaneOffset, o.laneOffset);
    gl.uniform1f(u.uTexPerPx, Lo.texPerPx);
    gl.uniform1f(u.uMaxLod, Lo.maxLod);
    gl.uniform1f(u.uLens, o.lens);
    gl.uniform1f(u.uBend, o.bend);
    gl.uniform1f(u.uTwist, o.twist);
    gl.uniform1f(u.uBlur, o.blur);
    gl.uniform1f(u.uMotionBlur, o.motionBlur);
    gl.uniform1f(u.uRipple, o.ripple);
    gl.uniform1f(u.uDim, o.dim);
    gl.uniform1f(u.uFade, o.fade ?? (vert ? 0.3 : 0.14));
    const flow = this.reduced ? 0 : o.flow;
    gl.uniform1f(u.uFlow, flow);
    gl.uniform1f(u.uFlowPhase, this.flowPhase);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // the same numbers for the CPU copy of the warp (hit-testing and the selection frame)
    this._st = {
      vert, L: 0.5 * (vert ? this.h : this.w), act, mouseOn: this.hover * act, mx: this.mouse[0], my: this.mouse[1],
      time: this.time, vel: this.wave, flow, flowPhase: this.flowPhase, lens: o.lens, bend: o.bend, twist: o.twist,
      ripple: o.ripple, fade: o.fade ?? (vert ? 0.3 : 0.14),
    };
  }


  /* ---------- selection frame ---------- */
  _initSelection() {
    const doc = this.el.ownerDocument || document;
    if (!doc.getElementById('shift-reel-css')) {
      const st = doc.createElement('style'); st.id = 'shift-reel-css'; st.textContent = SR_CSS; doc.head.appendChild(st);
    }
    const f = this.selEl = doc.createElement('div');
    f.className = 'sr-sel'; f.setAttribute('aria-hidden', 'true');
    const ns = 'http://www.w3.org/2000/svg';
    f.innerHTML = `<svg class="sr-svg" xmlns="${ns}"><path class="sr-halo"/><path class="sr-path" pathLength="1"/>`
      + '<line class="sr-tan"/>'.repeat(8) + '<circle class="sr-ctl" r="3"/>'.repeat(8) + '<rect class="sr-anc"/>'.repeat(8)
      + '<circle class="sr-pv" r="8"/></svg><div class="sr-tag"><b></b><i></i></div><div class="sr-size"></div>';
    this.selPath = f.querySelector('.sr-path'); this.selHalo = f.querySelector('.sr-halo');
    this.selTan = [...f.querySelectorAll('.sr-tan')]; this.selCtl = [...f.querySelectorAll('.sr-ctl')];
    this.selAnc = [...f.querySelectorAll('.sr-anc')]; this.selPv = f.querySelector('.sr-pv');
    this.selTag = f.querySelector('.sr-tag'); this.selSize = f.querySelector('.sr-size');
    this.el.appendChild(f);
    this._styleSelection();
  }
  _styleSelection() {
    const f = this.selEl, o = this.o;
    if (!f) return;
    f.style.display = o.selection ? '' : 'none';
    f.style.setProperty('--sr-halo', o.selectionHalo || 'transparent');
    f.style.setProperty('--sr-ls', clamp(+o.labelSize || 13, 8, 28) + 'px');
    f.classList.toggle('upper', !!o.uppercase);
    f.classList.toggle('box', o.handles === 'box');
    this._colKey = null; this._shapeKey = null;
    // clip to the reel along its length (magnified edge cards run past it); room for the tags across
    const vert = o.direction === 'vertical';
    f.style.clipPath = vert ? 'inset(0px -120px)' : 'inset(-80px 0px)';
    // the outline fades out where the strip's edge fade hides the cards
    const fp = (clamp(o.fade ?? (vert ? 0.3 : 0.14), 0, 1) * 50).toFixed(2);
    const m = `linear-gradient(${vert ? 'to bottom' : 'to right'}, transparent, #000 ${fp}%, #000 ${100 - fp}%, transparent)`;
    const svg = f.querySelector('svg');
    svg.style.maskImage = svg.style.webkitMaskImage = m;
    this._tagKey = null;
  }

  // CPU copy of the shader's warp: screen (main, cross) -> strip space
  _warp(px, py) {
    const U = this._st, L = U.L;
    const nx = px / L, an = Math.min(Math.abs(nx), 1);
    let x = px, y = py;
    if (U.ripple && U.mouseOn > 0.001) {
      const dx = x - U.mx, dy = y - U.my, r = Math.hypot(dx, dy);
      if (r > 0.001) {
        const k = Math.sin(r * 0.05 - U.time * 3.2) * 11 * U.ripple * Math.exp(-r * r / 45000) * U.mouseOn;
        x += dx / r * k; y += dy / r * k;
      }
    }
    const mag = 1 + U.lens * U.act * an * an * (0.55 + 0.45 * an);
    let sx = x / mag, sy = y / mag;
    const ph = nx * 3.4 - U.flowPhase;
    sy += U.vel * U.bend * (L * 0.16 * nx * an + 26 * Math.sin(nx * 4.2 + U.time * 0.8)) + U.flow * 30 * Math.sin(ph);
    sx += (U.vel * U.twist * nx * 0.32 + U.flow * U.twist * 0.07 * Math.cos(ph)) * sy;
    return [sx, sy];
  }
  _geo() {
    const o = this.o, vert = o.direction === 'vertical';
    const cm = vert ? o.cardHeight : o.cardWidth, cc = vert ? o.cardWidth : o.cardHeight;
    const lanes = clamp(Math.round(o.lanes), 1, 3);
    return { vert, cm, cc, lanes, P: cm + o.gap, crossPitch: cc + o.gap, r: Math.min(o.radius, cm / 2, cc / 2) };
  }
  _laneInfo(laneGeo, G) {
    const laneId = G.vert ? G.lanes - 1 - laneGeo : laneGeo;
    const dir = this.o.alternate && laneId % 2 ? -1 : 1;
    return { laneId, dir, laneY: (laneGeo - 0.5 * (G.lanes - 1)) * G.crossPitch };
  }
  // which card is under a (main, cross) point, or null
  _pick(p) {
    if (!this._st) return null;
    const G = this._geo(), [sx, sy] = this._warp(p[0], p[1]);
    const laneGeo = clamp(Math.floor(sy / G.crossPitch + 0.5 * G.lanes), 0, G.lanes - 1);
    const { laneId, dir, laneY } = this._laneInfo(laneGeo, G);
    const X = sx + this.scroll * dir + laneId * G.P * this.o.laneOffset;
    const idx = Math.floor(X / G.P + 0.5);
    const lx = X - idx * G.P, ly = sy - laneY;
    const hw = G.cm / 2, hh = G.cc / 2, r = G.r;
    const qx = Math.abs(lx) - hw + r, qy = Math.abs(ly) - hh + r;
    const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
    if (d > 0) return null;
    const n = this.items.length;
    return { laneGeo, idx, img: (((idx + laneId * 5) % n) + n) % n };
  }
  // strip space of a card-local point (main, cross) of card {laneGeo, idx}
  _cardToStrip(c, lx, ly, G) {
    const { laneId, dir, laneY } = this._laneInfo(c.laneGeo, G);
    return [c.idx * G.P + lx - this.scroll * dir - laneId * G.P * this.o.laneOffset, laneY + ly];
  }
  // invert the warp (Newton, warm-started): strip space -> screen (main, cross)
  _unwarp(t, guess) {
    let x = guess ? guess[0] : t[0], y = guess ? guess[1] : t[1];
    for (let k = 0; k < 8; k++) {
      const f = this._warp(x, y), ex = f[0] - t[0], ey = f[1] - t[1];
      if (ex * ex + ey * ey < 0.0025) break;
      const h = 0.5, fx = this._warp(x + h, y), fy = this._warp(x, y + h);
      const a = (fx[0] - f[0]) / h, b = (fy[0] - f[0]) / h, c = (fx[1] - f[1]) / h, d = (fy[1] - f[1]) / h;
      const det = a * d - b * c;
      if (Math.abs(det) < 1e-6) break;
      let dx = (d * ex - b * ey) / det, dy = (a * ey - c * ex) / det;
      const m = Math.hypot(dx, dy); if (m > 80) { dx *= 80 / m; dy *= 80 / m; }
      x -= dx; y -= dy;
    }
    return [x, y];
  }
  _toScreen(p) {
    return this._st.vert ? [this.w / 2 + p[1], this.h / 2 + p[0]] : [this.w / 2 + p[0], this.h / 2 - p[1]];
  }
  // card-local points (main, cross) of the outline, anchors and tag corners
  _cardShape(G) {
    const hw = G.cm / 2, hh = G.cc / 2, r = G.r, pts = [];
    const corners = [[hw - r, hh - r, 0], [hw - r, -hh + r, -Math.PI / 2], [-hw + r, -hh + r, -Math.PI], [-hw + r, hh - r, Math.PI / 2]];
    const ends = [[[-hw + r, hh], [hw - r, hh]], [[hw, hh - r], [hw, -hh + r]], [[hw - r, -hh], [-hw + r, -hh]], [[-hw, -hh + r], [-hw, hh - r]]];
    const N = 14, A = r > 0.5 ? 6 : 0;
    for (let sIdx = 0; sIdx < 4; sIdx++) {
      const [a, b] = ends[sIdx];
      for (let k = 0; k < N; k++) pts.push([a[0] + (b[0] - a[0]) * k / N, a[1] + (b[1] - a[1]) * k / N]);
      const [cx, cy, a0] = corners[(sIdx) % 4];
      if (A) for (let k = 0; k <= A; k++) { const ang = Math.PI / 2 + a0 - (Math.PI / 2) * k / A; pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]); }
      else pts.push([...b]);
    }
    // round: the rounded rectangle's real path nodes, where each corner curve starts and ends,
    // with tangents along the edge into the corner. box (or sharp corners): corners and side middles.
    let anchors, tangents;
    if (this.o.handles !== 'box' && r >= 3) {
      anchors = [[-hw + r, hh], [hw - r, hh], [hw, hh - r], [hw, -hh + r], [hw - r, -hh], [-hw + r, -hh], [-hw, -hh + r], [-hw, hh - r]];
      tangents = [[-1, 0], [1, 0], [0, 1], [0, -1], [1, 0], [-1, 0], [0, -1], [0, 1]];
    } else {
      anchors = [[-hw, hh], [0, hh], [hw, hh], [hw, 0], [hw, -hh], [0, -hh], [-hw, -hh], [-hw, 0]];
      tangents = [null, [1, 0], null, [0, 1], null, [1, 0], null, [0, 1]];
    }
    return { pts, anchors, tangents };
  }

  _updateSelection(now) {
    const o = this.o;
    const want = this.dragging && this._down && this._down.hit ? this._down.hit
      : (this.pointerIn && !this.dragging) ? this._pick(this.mouseTarget)
      : (this._selHold && now < this._selHold && this.sel) ? this.sel : null;
    const same = (a, b) => a && b && a.laneGeo === b.laneGeo && a.idx === b.idx;
    if (want && !same(want, this.sel)) {
      // glide from the old frame, or draw a new one in
      this.selFrom = this.selOn && this._selLast ? { ...this._selLast, t0: now } : null;
      this.selForm = this.selFrom ? null : now;
      this.sel = want; this._shapeKey = null; this._guess = null; this._tagKey = null;
    }
    const on = !!want;
    if (on !== this.selOn) { this.selOn = on; this.selEl.classList.toggle('on', on); this._updateCursor(); }
    if (!this.sel) return;
    if (!on && now - (this._offAt || (this._offAt = now)) > 400) return; // faded out: stop tracking
    if (on) this._offAt = 0;

    const G = this._geo();
    const key = G.cm + ',' + G.cc + ',' + G.r + ',' + o.handles;
    if (key !== this._shapeKey) { this._shapeKey = key; this._shape = this._cardShape(G); this._guess = null; }
    const S = this._shape, c = this.sel;
    const g = this._guess || [];
    const solve = (lp, i) => {
      const t = this._cardToStrip(c, lp[0], lp[1], G);
      const p = this._unwarp(t, g[i] || t);
      g[i] = p;
      return this._toScreen(p);
    };
    let P = S.pts.map((lp, i) => solve(lp, i));
    const n0 = S.pts.length;
    let A = S.anchors.map((lp, i) => solve(lp, n0 + i));
    // tangent directions on screen, from a point a little further along each side
    const T = S.tangents.map((tv, i) => {
      if (!tv) return null;
      const lp = S.anchors[i];
      const q = solve([lp[0] + tv[0] * 4, lp[1] + tv[1] * 4], n0 + 8 + i);
      const dx = q[0] - A[i][0], dy = q[1] - A[i][1], m = Math.hypot(dx, dy) || 1;
      return [dx / m, dy / m];
    });
    const vert = G.vert;
    const il = (ix, iy) => (vert ? [-iy, ix] : [ix, iy]);
    const cw = o.cardWidth / 2, ch = o.cardHeight / 2;
    let corners = [il(-cw, ch), il(cw, ch), il(cw, -ch), il(-cw, -ch)].map((lp, i) => solve(lp, n0 + 16 + i));
    this._guess = g;

    // fade with the strip's edge fade
    const mid = solve([0, 0], n0 + 20);
    const an = Math.min(1, Math.abs((vert ? mid[1] - this.h / 2 : mid[0] - this.w / 2) / this._st.L));
    this.selEl.style.opacity = on ? String(smooth(0, Math.max(this._st.fade, 0.001), 1 - an)) : '';

    // glide between cards
    if (this.selFrom) {
      const F = this.selFrom, e = outCubic((now - F.t0) / 380);
      const mix = (a, b) => a.map((p, i) => [b[i][0] + (p[0] - b[i][0]) * e, b[i][1] + (p[1] - b[i][1]) * e]);
      P = mix(P, F.P); A = mix(A, F.A); corners = mix(corners, F.corners);
      if (e >= 1) this.selFrom = null;
    }
    this._selLast = { P, A, corners };

    // draw-in: outline, then anchors pop, then the bezier handles grow out
    const ft = this.selForm ? (now - this.selForm) / 1000 : 9;
    let d = '';
    for (let i = 0; i < P.length; i++) d += (i ? 'L' : 'M') + P[i][0].toFixed(1) + ' ' + P[i][1].toFixed(1);
    d += 'Z';
    this.selPath.setAttribute('d', d); this.selHalo.setAttribute('d', d);
    const draw = outCubic(ft / 0.42);
    this.selPath.style.strokeDasharray = draw < 1 ? '1' : '';
    this.selPath.style.strokeDashoffset = draw < 1 ? String(1 - draw) : '';
    this.selHalo.style.opacity = String(draw);

    const bez = !!o.tangents, roundA = o.handles !== 'box';
    const rnd = (v) => v.toFixed(1);
    for (let i = 0; i < 8; i++) {
      const a = A[i];
      const pop = outBack((ft - 0.08 - i * 0.03) / 0.24);
      const size = (roundA ? 10 : 9) * pop;
      const el = this.selAnc[i];
      el.setAttribute('x', rnd(a[0] - size / 2)); el.setAttribute('y', rnd(a[1] - size / 2));
      el.setAttribute('width', rnd(Math.max(0, size))); el.setAttribute('height', rnd(Math.max(0, size)));
      el.setAttribute('rx', roundA ? rnd(size / 2) : rnd(1.5 * pop));
    }
    const pvPop = outBack((ft - 0.2) / 0.3);
    this.selPv.setAttribute('cx', rnd(mid[0])); this.selPv.setAttribute('cy', rnd(mid[1]));
    this.selPv.setAttribute('r', rnd(Math.max(0, 8 * pvPop)));
    this.selPv.style.display = o.pivot ? '' : 'none';
    // bezier handles on the side nodes: one line through the node, a dot at each end
    const sideLen = (i) => {
      const a = corners[i === 1 ? 0 : i === 3 ? 1 : i === 5 ? 2 : 3], b = corners[i === 1 ? 1 : i === 3 ? 2 : i === 5 ? 3 : 0];
      return Math.hypot(b[0] - a[0], b[1] - a[1]);
    };
    let ti = 0;
    const single = S.tangents.every(Boolean); // rounded: one handle per node, into its corner
    for (let k = 0; k < 8; k++) this.selTan[k].style.display = this.selCtl[k].style.display = 'none';
    for (let i = 0; i < 8; i++) {
      if (!S.tangents[i]) continue;
      const grow = bez ? outBack((ft - 0.26 - ti * 0.04) / 0.32) : 0;
      const len = Math.min(o.handleLength, single ? Math.max(12, G.r * 0.9) : sideLen(i) * 0.22) * grow;
      const a = A[i], t = T[i];
      for (let s = 0; s < (single ? 1 : 2); s++) {
        const k = single ? i : ti * 2 + s, sg = s ? -1 : 1;
        const x = a[0] + t[0] * len * sg, y = a[1] + t[1] * len * sg;
        const ln = this.selTan[k], ct = this.selCtl[k];
        ln.setAttribute('x1', rnd(a[0])); ln.setAttribute('y1', rnd(a[1])); ln.setAttribute('x2', rnd(x)); ln.setAttribute('y2', rnd(y));
        ct.setAttribute('cx', rnd(x)); ct.setAttribute('cy', rnd(y)); ct.setAttribute('r', rnd(3 * clamp(grow, 0, 1.2)));
        ln.style.display = ct.style.display = len > 0.5 ? '' : 'none';
      }
      ti++;
    }

    // tags follow the card's top and bottom edges
    const it = this.items[c.img] || {};
    const labels = o.labels || [];
    const label = it.label ?? (labels.length ? labels[c.img % labels.length] : '');
    const title = o.showTitle ? (it.file || it.title || '') : '';
    const tk = label + '|' + title;
    if (tk !== this._tagKey) {
      this._tagKey = tk;
      this.selTag.querySelector('b').textContent = label || '';
      this.selTag.querySelector('i').textContent = title;
      this.selTag.style.display = label || title ? '' : 'none';
    }
    // colour per item; badge text white or black; a bright colour's file name darkens on a light ground
    const col = it.color || o.selectionColor, ink = getComputedStyle(this.el).color;
    const ck = col + '|' + ink;
    if (ck !== this._colKey) {
      this._colKey = ck;
      const bright = srLuma(col) > 0.45, m = String(ink).match(/\d+(\.\d+)?/g) || [];
      const lightGround = m.length >= 3 && (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) < 110;
      const f = this.selEl;
      f.style.setProperty('--sr-sel', col);
      f.style.setProperty('--sr-text', o.selectionText || (bright ? '#151515' : '#fff'));
      f.style.setProperty('--sr-file', lightGround && bright ? `color-mix(in srgb, ${col} 45%, ${ink})` : col);
    }
    const [tl, tr, br, bl] = corners;
    const tagIn = outCubic((ft - 0.16) / 0.3);
    const ta = Math.atan2(tr[1] - tl[1], tr[0] - tl[0]) * 180 / Math.PI;
    this.selTag.style.transform = `translate(${rnd(tl[0])}px, ${rnd(tl[1])}px) rotate(${ta.toFixed(2)}deg) translate(-1px, calc(-100% - ${rnd(12 + (1 - tagIn) * 8)}px))`;
    this.selTag.style.opacity = String(tagIn);
    const bm = [(bl[0] + br[0]) / 2, (bl[1] + br[1]) / 2];
    const ba = Math.atan2(br[1] - bl[1], br[0] - bl[0]) * 180 / Math.PI;
    this.selSize.classList.toggle('off', !o.showSize);
    this.selSize.style.transform = `translate(${rnd(bm[0])}px, ${rnd(bm[1])}px) rotate(${ba.toFixed(2)}deg) translate(-50%, ${rnd(9 + (1 - tagIn) * 6)}px)`;
    this.selSize.style.opacity = String(tagIn);
    const sz = `${Math.round(Math.hypot(tr[0] - tl[0], tr[1] - tl[1]))} × ${Math.round(Math.hypot(bl[0] - tl[0], bl[1] - tl[1]))}`;
    if (this.selSize.textContent !== sz) this.selSize.textContent = sz;
  }

  _fallback() {
    this.canvas.remove();
    const row = document.createElement('div');
    Object.assign(row.style, { display: 'flex', gap: this.o.gap + 'px', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: this.o.direction === 'vertical' ? 'column' : 'row' });
    for (const it of this.o.images) {
      const src = typeof it === 'string' ? it : it.src;
      if (!src) continue;
      const img = new Image(); img.src = src; img.alt = it.title || '';
      Object.assign(img.style, { width: this.o.cardWidth + 'px', height: this.o.cardHeight + 'px', objectFit: 'cover', borderRadius: this.o.radius + 'px', flex: 'none' });
      row.appendChild(img);
    }
    this.el.appendChild(row);
  }
}
