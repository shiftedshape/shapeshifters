/*!
 * Shift Reel v1.0 — WebGL lens carousel
 * Shapeshifters · shapeshifters.supply
 *
 * A slowly rotating strip of thumbnails, rendered in one fragment shader.
 * Hover wakes the lens: edges magnify, bend and blur, a liquid ripple follows
 * the cursor. Drag to throw it; the strip waves and motion-blurs with speed.
 * Horizontal or vertical, 1–3 lanes, zero dependencies, WebGL2.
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
uniform float uLens, uBend, uTwist, uBlur, uMotionBlur, uRipple, uDim, uFade, uLaneOffset;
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

  // velocity wave + twist
  s.y += uVel * uBend * (L * 0.16 * nx * an + 26.0 * sin(nx * 4.2 + uTime * 0.8));
  s.x += uVel * uTwist * s.y * nx * 0.32;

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
  fade: null,            // edge fade (0–1 of half length); null = auto
  draggable: true,
  wheel: false,          // horizontal trackpad / shift+wheel scrolls the reel
  maxDpr: 2,
  placeholder: '#1d1d1d',
  onActiveChange: null,  // (index, item) => void
};

const UNIFORMS = ['uAtlas','uRes','uDpr','uTime','uScroll','uVel','uAct','uMouseOn','uVertical','uMouse','uCard','uGrid','uPad','uGap','uRadius','uCount','uLanes','uAlternate','uTexPerPx','uMaxLod','uLens','uBend','uTwist','uBlur','uMotionBlur','uRipple','uDim','uFade','uLaneOffset'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export default class ShiftReel {
  constructor(container, options = {}) {
    this.el = container;
    this.o = { ...SHIFT_REEL_DEFAULTS, ...options };
    this.scroll = 0; this.vel = this.o.speed; this.wave = 0;
    this.hover = 0; this.hoverTarget = 0; this.dragging = false;
    this.mouse = [0, 0]; this.mouseTarget = [0, 0];
    this.time = 0; this.active = -1; this.running = true; this.visible = true;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    const cv = this.canvas = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    Object.assign(cv.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', touchAction: 'pan-y', userSelect: 'none', webkitUserSelect: 'none' });
    container.appendChild(cv);

    const gl = this.gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { this._fallback(); return; }
    this._initGL();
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
  destroy() {
    cancelAnimationFrame(this._raf);
    this._ro && this._ro.disconnect();
    this._io && this._io.disconnect();
    document.removeEventListener('visibilitychange', this._vis);
    const cv = this.canvas;
    for (const [t, f] of this._handlers || []) cv.removeEventListener(t, f);
    if (this.gl) { this.gl.deleteTexture(this.tex); this.gl.deleteProgram(this.prog); this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    cv.remove();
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
    on('pointerenter', (e) => { if (e.pointerType === 'mouse') this.hoverTarget = 1; });
    on('pointerleave', (e) => { if (!this.dragging) this.hoverTarget = 0; });
    on('pointermove', (e) => {
      this.mouseTarget = local(e);
      if (e.pointerType === 'mouse') this.hoverTarget = 1;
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
      this._lastMain = this.mouseTarget[0]; this._lastMove = performance.now();
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = 'grabbing';
    });
    const end = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (performance.now() - this._lastMove > 80) this.vel *= 0.2;   // held still before release
      this.vel = clamp(this.vel, -6000, 6000);
      if (e.pointerType !== 'mouse' || e.type === 'pointercancel') this.hoverTarget = 0;
      this._updateCursor();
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
  _updateCursor() { this.canvas.style.cursor = this.o.draggable ? 'grab' : 'default'; }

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
    const act = clamp(o.idleEffect + (1 - o.idleEffect) * Math.max(this.hover, this.dragging ? 1 : 0), 0, 1);

    this._emitActive();
    this._draw(act);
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
    gl.drawArrays(gl.TRIANGLES, 0, 3);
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
