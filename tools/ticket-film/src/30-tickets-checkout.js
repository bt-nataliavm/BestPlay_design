// ───────────────────────── scenes 1–2: on sale → checkout ─────────────────────────
const back = new Layer(), front = new Layer();
const tHero = makeTicket({ base: C.violet, ink: '#FFFFFF' }, Math.max(2, 3.1 * S), 5);
const tOrange = makeTicket({ base: C.orange, ink: C.ink }, Math.max(2, 1.4 * S), 1);
const tLime = makeTicket({ base: C.lime, ink: C.ink }, Math.max(2, 1.4 * S), 2);
const scTickets = new THREE.Scene();

const PH = 760, SC2 = PH / TH, PANEL = 690, UNDER = 60, PW = PANEL + UNDER;     // checkout: ticket (475) + panel (690)
const TX2 = -(TW * SC2 + PANEL) / 2 + TW * SC2 / 2, PIVX = TW * SC2 / 2 - UNDER; // ticket centre, hinge relative to it
const PLUS = [664, 340], MINUS = [520, 340], COUNT = [592, 340], PAY = [405, 658], PAYW = 594, PAYH = 108;
const panelToWorld = (x, y) => [TX2 + PIVX + x, PH / 2 - y];
const T_PLUS = 3.45, T_PAY = 4.38, T_DOT = 4.52;

const zoomA = t => 1 + .012 * seg(t, .9, 2.3) + .062 * smooth(seg(t, 2.35, 4.75));
const setZoom = z => { cam.zoom = z; cam.updateProjectionMatrix(); };
const withZoom = (g, z, fn) => { g.save(); g.translate(960, 540); g.scale(z, z); g.translate(-960, -540); fn(); g.restore(); };

// checkout panel ---------------------------------------------------------------
const pk = Math.max(1.5, 1.2 * S), panelC = makeCanvas(PW * pk, PH * pk), panelG = panelC.getContext('2d', CPU), panelTex = canvasTexture(panelC, true); let panelKey = null;
const panel = new THREE.Group();
const panelShadow = new THREE.Mesh(unitPlane, shadowMat()); panelShadow.frustumCulled = false; panelShadow.renderOrder = 45; panelShadow.position.set(PW / 2 + 8, -40, -1);
Object.assign(panelShadow.material.uniforms.uSize.value, { x: PW * .95, y: PH * .94 }); panelShadow.material.uniforms.uSig.value = 40;
const panelFace = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.ShaderMaterial({ vertexShader: FACE_VERT, side: THREE.DoubleSide, uniforms: { m: { value: panelTex }, k: { value: 1 } },
  fragmentShader: `uniform sampler2D m; uniform float k; varying vec2 vUv; void main(){ vec4 c=texture2D(m,vUv,-.6); gl_FragColor=vec4(c.rgb*k,c.a); }`, ...PRE }));
panelFace.position.x = PW / 2; panelFace.renderOrder = 46; panel.add(panelShadow, panelFace);
scTickets.add(tOrange.grp, tLime.grp, panel, tHero.grp);

const digitW = (size, wt) => Math.max(...[...'0123456789'].map(d => measure(d, size, wt, 0)));   // tabular cell
// each entry: a static glyph or a rolling column position; cells never change width
function rollLine(g, cells, x, y, size, { wt = 700, fill = C.ink, align = 'left', track = -.03, roll = .92 } = {}) {
  const dw = digitW(size, wt), adv = c => (typeof c === 'number' ? dw : measure(c, size, wt, 0)) + track * size; let w = -track * size; cells.forEach(c => w += adv(c));
  let cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x; g.font = FONT(size, wt); g.letterSpacing = '0px'; g.fillStyle = fill; g.textBaseline = 'alphabetic'; g.textRendering = 'geometricPrecision';
  const ga = g.globalAlpha;
  cells.forEach(c => {
    if (typeof c === 'number') { const f = Math.floor(c + 1e-6), r = Math.max(0, c - f);
      for (const [d, o] of [[f, -r], [f + 1, 1 - r]]) { const al = smooth(1 - Math.abs(o) * 1.06); if (al <= .002) continue; const s = String(((d % 10) + 10) % 10); g.globalAlpha = ga * al; g.fillText(s, cx + (dw - measure(s, size, wt, 0)) / 2, y + o * size * roll); }
      g.globalAlpha = ga;
    } else g.fillText(c, cx, y); cx += adv(c);
  }); return w;
}
const moneyCells = (t, t0) => [FILM.CUR, ...[...FILM.PRICE.toFixed(2)].map((ch, i) => { if (ch === '.') return ch; const a = +ch, b = +(FILM.PRICE * 2).toFixed(2)[i]; return a + ((b - a + 10) % 10) * EIO(seg(t, t0 + i * .045, t0 + .40 + i * .045)); })];
function lockIcon(g, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; rr(g, -9, -1, 18, 14, 3.6); g.fill(); g.strokeStyle = col; g.lineWidth = 2.7; g.beginPath(); g.moveTo(-5.4, 0); g.lineTo(-5.4, -5); g.arc(0, -5, 5.4, PI, 0); g.lineTo(5.4, 0); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 5.4, 2, 0, TAU); g.fill(); g.restore(); }

function drawPanel(t) {
  const st = Math.min(t, 4.6), key = t < 2.5 ? 'pre' : (t > 3.12 && t < 3.40) ? 'hold1' : (t > 4.02 && t < 4.33) ? 'hold2' : st.toFixed(5);
  if (key === panelKey) return; panelKey = key; const g = panelG;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, panelC.width, panelC.height); g.setTransform(panelC.width / PW, 0, 0, panelC.height / PH, 0, 0);
  g.fillStyle = '#FFFFFF'; rr(g, 0, 0, PW, PH, 38); g.fill();
  const L = UNDER + 48, Rr = PW - 48; let i = 0;
  const row = fn => { const p = seg(t, 2.54 + i * .044, 2.96 + i * .044), e = EO(p); i++; if (p <= 0) return; g.save(); g.globalAlpha = smooth(p * 2.6); g.translate(0, 30 * (1 - e)); fn(); g.restore(); };
  row(() => text(g, FILM.BRAND, L, 88, 42));
  row(() => lockIcon(g, Rr - 14, 72, 1.45, C.ink));
  row(() => text(g, FILM.EVENT, L - 3, 194, 88, { track: -.045 }));
  row(() => text(g, `${FILM.CITY} · ${FILM.DATE}`, L, 246, 32, { wt: 500, track: -.015, fill: '#5E6472' }));
  row(() => {
    text(g, 'Tickets', L, 351, 34, { wt: 600, track: -.02 });
    g.fillStyle = '#EDEDF6'; rr(g, 482, 302, 220, 76, 38); g.fill();
    const press = clamp(1 - Math.abs(t - T_PLUS) / .09), black = t < T_PLUS ? 0 : 1 - smooth(seg(t, T_PLUS + .16, T_PLUS + .42));
    for (const [cx, cy, plus] of [[...MINUS, 0], [...PLUS, 1]]) {
      const b = plus ? black : 0, r = 29 * (plus ? 1 - .10 * press : 1); g.fillStyle = mixHex('#FFFFFF', '#000000', b); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
      g.strokeStyle = mixHex(C.ink, '#FFFFFF', b); g.lineWidth = 4.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 10, cy); g.lineTo(cx + 10, cy); if (plus) { g.moveTo(cx, cy - 10); g.lineTo(cx, cy + 10); } g.stroke();
    }
    rollLine(g, [1 + EIO(seg(t, T_PLUS, T_PLUS + .34))], COUNT[0], COUNT[1] + 13, 36, { align: 'center' });
  });
  row(() => { text(g, 'Total', L, 507, 34, { wt: 600, track: -.02 }); rollLine(g, moneyCells(t, T_PLUS + .02), Rr, 510, 50, { align: 'right' }); });
  row(() => {
    const s = 1 - .04 * smooth(seg(t, T_PAY - .05, T_PAY + .01)); g.translate(PAY[0], PAY[1]); g.scale(s, s);
    g.fillStyle = C.violet; rr(g, -PAYW / 2, -PAYH / 2, PAYW, PAYH, PAYH / 2); g.fill();
    const a = 1 - smooth(seg(t, T_PAY, T_PAY + .08)); g.globalAlpha *= a;
    if (a > 0) { const sz = 42, wp = measure('Pay ', sz, 600, -.02), cells = moneyCells(t, T_PLUS + .05), wn = 4 * digitW(sz, 600) + measure(FILM.CUR, sz, 600, 0) + measure('.', sz, 600, 0) - 5 * .02 * sz, x0 = -(wp + wn) / 2;
      text(g, 'Pay', x0, 15, sz, { wt: 600, track: -.02, fill: '#fff' }); rollLine(g, cells, x0 + wp, 15, sz, { wt: 600, fill: '#fff', track: -.02 }); }
  });
  if (t > T_PAY + .03) { const r = 11 * spring(t - T_PAY - .03, .12); g.globalAlpha = 1; g.fillStyle = C.pale; g.beginPath(); g.arc(PAY[0], PAY[1], Math.max(0, r), 0, TAU); g.fill(); }
  panelTex.needsUpdate = true;
}

// cursor -------------------------------------------------------------------------
const W2S = (x, y) => [960 + x, 540 - y], TIP1 = W2S(...panelToWorld(PLUS[0] + 13, PLUS[1] + 14)), TIP2 = W2S(...panelToWorld(PAY[0] + 176, PAY[1] + 8));
function cursorAt(t) {
  const q = (a, c, b, s) => { const u = 1 - s; return [0, 1].map(i => u * u * a[i] + 2 * u * s * c[i] + s * s * b[i]); };
  const idle = [2.2 * Math.sin(t * 3.1), 1.6 * Math.cos(t * 2.7)];
  let p = t < 3.55 ? q([2060, 930], [1730, 600], TIP1, EIO(seg(t, 2.72, 3.36))) : q(TIP1, [1640, 700], TIP2, EIO(seg(t, 3.65, 4.30)));
  const still = 1 - smooth(seg(t, 3.30, 3.38)) + smooth(seg(t, 3.62, 3.7)) * (1 - smooth(seg(t, 4.24, 4.30)));
  return [p[0] + idle[0] * still, p[1] + idle[1] * still];
}
function drawCursor(g, t) {
  if (t < 2.72) return; const [x, y] = cursorAt(t), k = 4.7 * (1 - .13 * Math.max(clamp(1 - Math.abs(t - T_PLUS) / .10), clamp(1 - Math.abs(t - T_PAY) / .10)));
  g.save(); g.translate(x, y); g.scale(k, k); g.rotate(-3 * DEG); g.lineJoin = 'round';
  g.beginPath(); [[0, 0], [0, 17], [4, 13.3], [6.5, 19.2], [9.5, 18], [7, 12.2], [12.2, 12.2]].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath();
  g.shadowColor = 'rgba(9,10,40,.34)'; g.shadowBlur = 16 * S; g.shadowOffsetY = 7 * S; g.strokeStyle = '#fff'; g.lineWidth = 2.7; g.stroke(); g.shadowColor = 'transparent';
  g.fillStyle = '#000'; g.fill(); g.strokeStyle = '#000'; g.lineWidth = .5; g.stroke(); g.restore();
}
function drawClickRays(g, t) {
  const p = seg(t, T_PLUS, T_PLUS + .36); if (p <= 0 || p >= 1) return; const [x, y] = W2S(...panelToWorld(...PLUS)), a = EO(p), b = EO(seg(p, .16, 1));
  g.strokeStyle = C.violet; g.lineCap = 'round'; g.lineWidth = 5 * (1 - p * .5);
  for (let i = 0; i < 10; i++) { const an = (i + .5) / 10 * TAU, r0 = 37 + 17 * b, r1 = 37 + 21 * a; if (r1 - r0 < .3) continue; g.beginPath(); g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); g.stroke(); }
}

// scene 1 type --------------------------------------------------------------------
const H1 = 344, L_BRAND = layout(FILM.BRAND, 74), L_ON = layout(FILM.HEAD1[0], H1, 700, -.045), L_SALE = layout(FILM.HEAD1[1], H1, 700, -.045), TXL = 112;
function drawHeadline(g, t) {
  const out = i => -1080 * bezierOut(seg(t, 2.20 + i * .018, 2.48 + i * .018));
  g.save(); g.translate(out(0), 0); flyText(g, L_BRAND, TXL, 158, t, .42, .04, C.ink, .22); g.restore();
  g.save(); g.translate(out(1), 0); flyText(g, L_ON, TXL - 16, 508, t, .46, .05, C.ink); g.restore();
  g.save(); g.translate(out(2), 0); flyText(g, L_SALE, TXL - 12, 812, t, .52, .05, C.ink); underline(g, TXL + 4, 878, L_SALE.w - 30, t, .90); g.restore();
}
const bezierOut = bezier(.55, 0, .45, 1);

const eul = new THREE.Euler(), vv = new THREE.Vector3();
function poseHero(t) {
  const a = EO(seg(t, .35, 1.02)), b = EIO(seg(t, 2.20, 2.62)), c = EO(seg(t, 2.50, 3.0));
  const w = smooth(seg(t, .75, 1.35)) * (1 - b), s0 = 3.12 - .70 * Math.min(t, 1.1);
  let s = Math.exp(lerp(Math.log(s0), 0, a)); s = lerp(s, SC2, b);
  const rz = lerp(lerp(30 - 7 * Math.min(t, 1.1), 6, a), 0, b) + w * .8 * Math.sin(2.2 * (t - .8)), rx = lerp(lerp(-.30, -.035, a), 0, b) + w * .03 * Math.sin(1.9 * t), ry = lerp(lerp(.36, .10, a), 0, b) + w * .05 * Math.sin(1.6 * t + .6);
  const fy = lerp(TH / 2 - OBJ_Y, 0, a), x = lerp(lerp(lerp(-60, 0, t), 412, a), lerp(0, TX2, c), b), y = lerp(lerp(-10, -4, a), 0, b) + w * 5 * Math.sin(1.7 * t);
  eul.set(rx, ry, rz * DEG); vv.set(0, fy * s, 0).applyEuler(eul); return { s, rx, ry, rz: rz * DEG, x: x - vv.x, y: y - vv.y, z: -vv.z, b, c };
}
function setT(k, x, y, z, s, rx, ry, rz) { k.grp.position.set(x, y, z); k.grp.rotation.set(rx, ry, rz); k.grp.scale.setScalar(s); }
function sceneTickets(t) {
  const z = zoomA(t), h = poseHero(t), f = EO(seg(t, .42, 1.12)) * (1 - EIO(seg(t, 2.20, 2.50))), w = smooth(seg(t, .75, 1.35)) * (1 - h.b), sides = f > .0005;
  setT(tHero, h.x, h.y, h.z, h.s, h.rx, h.ry, h.rz); tHero.pose(t, 0); tHero.setShadow(lerp(1, .42, h.b), lerp(1, .62, h.b)); bakeObjectShadow(tHero);
  tOrange.grp.visible = tLime.grp.visible = sides;
  if (sides) {
    const s = h.s * lerp(.975, .94, f);
    setT(tOrange, h.x - 176 * f, h.y - 12 * f, -30 * f, s, h.rx, h.ry, h.rz + (11 * f + w * 1.1 * Math.sin(1.8 * t + 2)) * DEG); tOrange.pose(t, .55); bakeObjectShadow(tOrange); tOrange.setShadow(.8, .8 * smooth(f * 1.5));
    setT(tLime, h.x + 196 * f, h.y - 14 * f, -20 * f, s, h.rx, h.ry, h.rz - (14 * f + w * 1.1 * Math.sin(1.7 * t + .5)) * DEG); tLime.pose(t, 2.1); bakeObjectShadow(tLime); tLime.setShadow(.8, .8 * smooth(f * 1.5));
  }
  const th = (1 - EO(seg(t, 2.47, 3.0))) * 116 * DEG; panel.visible = t > 2.47;
  if (panel.visible) { drawPanel(t); panel.position.set(h.x + PIVX, 0, -3); panel.rotation.set(0, th, 0); panelFace.material.uniforms.k.value = 1 - .13 * Math.sin(Math.min(th, PI / 2)); panelShadow.material.uniforms.uA.value = .22 * clamp(1 - th / 1.1); }
  setZoom(z); clearTo(C.bg);
  if (t < 2.56 && t > .4) back.draw(t > 1.36 && t < 2.2 ? 'hl' + z.toFixed(6) : 'h' + t, g => withZoom(g, z, () => drawHeadline(g, t)));
  pass(scTickets);
  if (t > 2.7) front.draw('cur' + t, g => { withZoom(g, z, () => { drawClickRays(g, t); drawCursor(g, t); }); drawFlood(g, t, z); });
}
// three circles from the dot in the Pay button; the last one floods the frame
const FLOOD = bezier(.42, 0, .30, 1);
function drawFlood(g, t, z) {
  if (t < T_DOT) return; const p = panelToWorld(...PAY), x = 960 + p[0] * z, y = 540 - p[1] * z;
  [[C.pale, 0], [C.lav, .042], [C.violet, .088]].forEach(([c, d]) => { const r = 1560 * FLOOD(seg(t, T_DOT + d, T_DOT + d + .235)); if (r > 0) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } });
}
