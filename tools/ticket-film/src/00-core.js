// ───────────────────────── film variables ─────────────────────────
const Q = new URLSearchParams(location.search);
const FILM = {
  BRAND: Q.get('brand') || 'bestplay',
  EVENT: 'Afterhours', CITY: 'London', CODE: 'LDN', DATE: '24 Aug', TIME: '22:00',
  PRICE: 45, CUR: '£',
  HEAD1: ['On', 'sale.'], HEAD2: ['Sold', 'out.'],
  DUR: 12.5, FPS: 60,
};
const C = {
  bg: '#F4F5F2', ink: '#091023', violet: '#625AFB', lime: '#C3F958', teal: '#52E6CD', lav: '#A799FC',
  orange: '#FF7A45', coral: '#F4644A', pink: '#FF9BD2', navy: '#100E35', glow: '#2B1F8A', pale: '#DDD8FF',
  mint: '#86F09A', seat: '#433BA6',
};
const W = +(Q.get('w') || window.FILM_W || 960), H = Math.round(W * 9 / 16), S = W / 1920;   // design space is 1920×1080

// ───────────────────────── pure maths ─────────────────────────
const PI = Math.PI, TAU = PI * 2, DEG = PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const smooth = p => { p = clamp(p); return p * p * (3 - 2 * p); };
const smoother = p => { p = clamp(p); return p * p * p * (p * (p * 6 - 15) + 10); };
function bezier(x1, y1, x2, y2) {
  const f = (a, b, s) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
  return p => {
    if (p <= 0) return 0; if (p >= 1) return 1;
    let lo = 0, hi = 1, s = p;
    for (let i = 0; i < 40; i++) { s = (lo + hi) / 2; f(x1, x2, s) < p ? lo = s : hi = s; }
    return f(y1, y2, s);
  };
}
const EO = bezier(0.16, 1, 0.3, 1);          // the film's ease: fast in, long ease-out
const EIO = bezier(0.62, 0.02, 0.12, 1);     // same landing with a short wind-up, for object hand-offs
const EI = bezier(0.6, 0, 0.9, 0.4);
// under-damped spring, 6.5 % overshoot; `peak` = seconds to the top of the overshoot
function spring(t, peak = 0.26) {
  if (t <= 0) return 0;
  const z = 0.656, wd = PI / peak, w = wd / Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
}
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const V3 = h => new THREE.Vector3(...hex(h));
const mixHex = (a, b, p) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], p) * 255).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => { const c = hex(h).map(v => Math.round(v * 255)); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const money = v => FILM.CUR + v.toFixed(2);

// ───────────────────────── renderer ─────────────────────────
THREE.ColorManagement.enabled = false;
const canvas = document.getElementById('c'); canvas.width = W; canvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.sortObjects = true;
const gl = renderer.getContext();
const RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
const rtSub = RT(W, H, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtAcc = RT(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });

const camFS = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const D = 540 / Math.tan(14 * DEG);                       // camera distance: 1 unit = 1 design px at z = 0
const cam = new THREE.PerspectiveCamera(28, 16 / 9, 60, 9000);
cam.position.z = D; cam.updateMatrixWorld();
const VERT_FS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const PRE = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const fsGeo = new THREE.PlaneGeometry(2, 2);
function fsQuad(frag, uniforms, extra = PRE) {
  const m = new THREE.Mesh(fsGeo, new THREE.ShaderMaterial({ vertexShader: VERT_FS, fragmentShader: frag, uniforms, ...extra }));
  m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); s.u = uniforms; return s;
}
const OFF = { blending: THREE.NoBlending, depthTest: false, depthWrite: false };
const accPass = fsQuad(`uniform sampler2D m; uniform float k; varying vec2 vUv;
  void main(){ vec3 c=clamp(texture2D(m,vUv).rgb,0.,1.); c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); gl_FragColor=vec4(c*k,1.); }`,
  { m: { value: rtSub.texture }, k: { value: 1 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
const outPass = fsQuad(`uniform sampler2D m; varying vec2 vUv;
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  void main(){ vec3 c=texture2D(m,vUv).rgb; c=mix(c*12.92,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c));
    float n=h(gl_FragCoord.xy)+h(gl_FragCoord.xy+57.3)-1.; gl_FragColor=vec4(c+n/255.,1.); }`, { m: { value: rtAcc.texture } }, OFF);

let sceneTarget = rtSub, jit = [0, 0];
const pass = (scene, camera = cam) => { renderer.setRenderTarget(sceneTarget); renderer.render(scene, camera); };
const clearTo = h => { const c = hex(h); renderer.setRenderTarget(sceneTarget); renderer.setClearColor(new THREE.Color(...c), 1); renderer.clear(true, true, false); };
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

// one output frame = N subframes across a 180° shutter, averaged in linear light, each with a sub-pixel jitter
function renderFrame(t, N = 8, shutter = 0.5 / FILM.FPS, draw = film) {
  renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 0); renderer.clear();
  for (let i = 0; i < N; i++) {
    jit = [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]; cam.setViewOffset(W, H, jit[0], jit[1], W, H);
    draw(Math.min(t + (i / N) * shutter, FILM.DUR));
    accPass.u.k.value = 1 / N; renderer.setRenderTarget(rtAcc); renderer.render(accPass, camFS);
  }
  renderer.setRenderTarget(null); renderer.render(outPass, camFS);
}

// ───────────────────────── 2D layers ─────────────────────────
const CPU = {};   // the MP4 render asks for willReadFrequently here (bit-identical glyphs); live, the GPU rasteriser is faster
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }
function canvasTexture(c, mip = false) {
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.NoColorSpace; x.premultiplyAlpha = true; x.generateMipmaps = mip;
  x.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; x.magFilter = THREE.LinearFilter; x.anisotropy = mip ? 8 : 1; return x;
}
class Layer {                                            // full-frame canvas; shares the camera's sub-pixel jitter, so type is supersampled like the 3D
  constructor() {
    this.c = makeCanvas(W, H); this.g = this.c.getContext('2d', CPU); this.tex = canvasTexture(this.c); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.key = null;
    this.scene = fsQuad(`uniform sampler2D m; varying vec2 vUv; void main(){ gl_FragColor=texture2D(m,vUv); }`, { m: { value: this.tex } });
  }
  draw(key, fn) {
    key += '|' + jit; if (key !== this.key) { const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.setTransform(S, 0, 0, S, -jit[0], -jit[1]); fn(g); this.tex.needsUpdate = true; this.key = key; }
    pass(this.scene, camFS);
  }
}

// ───────────────────────── type ─────────────────────────
const FONT = (size, wt = 700) => `${wt} ${size}px "Inter Display"`;
const mctx = makeCanvas(8, 8).getContext('2d', CPU);
function measure(str, size, wt = 700, track = -0.04) { mctx.font = FONT(1000, wt); mctx.letterSpacing = '0px'; return (mctx.measureText(str).width / 1000 + track * Math.max(0, str.length - 1)) * size; }
function layout(str, size, wt = 700, track = -0.04) {    // per-glyph x positions with real kerning
  mctx.font = FONT(1000, wt); mctx.letterSpacing = '0px'; const out = [];
  [...str].forEach((ch, i, a) => { const w = mctx.measureText(ch).width, x = mctx.measureText(a.slice(0, i + 1).join('')).width - w; out.push({ ch, x: (x / 1000 + i * track) * size, w: w / 1000 * size }); });
  return { glyphs: out, w: measure(str, size, wt, track), size, wt };
}
function text(g, str, x, y, size, { wt = 700, track = -0.04, align = 'left', fill = C.ink } = {}) {
  const w = measure(str, size, wt, track); g.font = FONT(size, wt); g.letterSpacing = (track * size) + 'px'; g.fillStyle = fill; g.textBaseline = 'alphabetic'; g.textRendering = 'geometricPrecision';
  g.fillText(str, align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, y); g.letterSpacing = '0px'; return w;
}
// letters fly in one by one from below: 60 % of the font size, slight rotation, spring
function flyText(g, L, x, y, t, t0, stagger = 0.05, fill = C.ink, peak = 0.25) {
  g.font = FONT(L.size, L.wt); g.textBaseline = 'alphabetic'; g.fillStyle = fill; g.textRendering = 'geometricPrecision'; g.letterSpacing = '0px';
  L.glyphs.forEach((q, i) => {
    const p = t - t0 - i * stagger; if (p <= 0) return;
    const s = spring(p, peak), k = 1 - s; g.save(); g.globalAlpha = smooth(p / 0.13);
    g.translate(x + q.x + q.w / 2, y + k * 0.6 * L.size); g.rotate(k * 11 * DEG); g.fillText(q.ch, -q.w / 2, 0); g.restore();
  });
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// hand-drawn stroke: centre line P(s) → outline polygon with pen-pressure width
function penStroke(g, P, width, prog, fill) {
  if (prog <= 0) return; const n = 90, m = Math.max(2, Math.ceil(n * prog)), L = [], R = [];
  for (let i = 0; i <= m; i++) {
    const s = Math.min(prog, i / n), a = P(Math.max(0, s - .004)), b = P(Math.min(1, s + .004)), p = P(s);
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, tip = clamp((prog - s) / 0.035);
    const w = width(s) * 0.5 * Math.sqrt(1 - (1 - tip) * (1 - tip));
    L.push([p[0] - dy / d * w, p[1] + dx / d * w]); R.push([p[0] + dy / d * w, p[1] - dx / d * w]);
  }
  g.fillStyle = fill; g.beginPath(); L.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); R.reverse().forEach(q => g.lineTo(...q)); g.closePath(); g.fill();
  const p0 = P(0), w0 = width(0) * .5; g.beginPath(); g.arc(p0[0], p0[1], w0, 0, TAU); g.fill();
}
const cubic = (a, b, c, d) => s => { const u = 1 - s; return [0, 1].map(i => u * u * u * a[i] + 3 * u * u * s * b[i] + 3 * u * s * s * c[i] + s * s * s * d[i]); };
function underline(g, x, y, w, t, t0, fill = C.violet) {  // long stroke, then a shorter one under it
  const k = w / 640, a = EIO(seg(t, t0, t0 + 0.23)), b = EIO(seg(t, t0 + 0.17, t0 + 0.35));
  const P1 = cubic([x - 6 * k, y + 16 * k], [x + w * .3, y - 12 * k], [x + w * .68, y - 14 * k], [x + w * 1.02, y - 2 * k]);
  const P2 = cubic([x + w * .2, y + 47 * k], [x + w * .42, y + 27 * k], [x + w * .6, y + 25 * k], [x + w * .84, y + 31 * k]);
  penStroke(g, s => { const p = P1(s); p[1] += Math.sin(s * 9.5 + .6) * 1.8 * k; return p; }, s => k * (9 + 13 * Math.pow(Math.sin(PI * Math.pow(s, .72)), .8) + 2.2 * Math.sin(s * 13)), a, fill);
  penStroke(g, s => { const p = P2(s); p[1] += Math.sin(s * 8 + 2) * 1.4 * k; return p; }, s => k * (6 + 9.5 * Math.pow(Math.sin(PI * Math.pow(s, .6)), .9) + 1.6 * Math.sin(s * 11 + 1)), b, fill);
}
