// ───────────────────────── scenes 3–4: success → venue ─────────────────────────
const ROWS = [236, 272, 308, 344, 408, 444, 480], SL = 520, SR = 12.4, SEATS = 500, T0 = 6.0, T1 = 8.45, DISC = 150;
const ROWCOL = [C.lime, C.lime, C.mint, C.mint, C.teal, C.teal, C.teal];
const FCOUNT = bezier(.32, .12, .42, 1);
const venueData = (() => {
  const per = ROWS.map(r => 2 * SL + TAU * r), tot = per.reduce((a, b) => a + b), raw = per.map(p => p / tot * SEATS), n = raw.map(Math.floor);
  raw.map((v, i) => [v - n[i], i]).sort((a, b) => b[0] - a[0]).slice(0, SEATS - n.reduce((a, b) => a + b)).forEach(([, i]) => n[i]++);
  const at = (r, s) => { const P = 2 * SL + TAU * r; s = ((s % P) + P) % P; const h = SL / 2, a = PI * r;         // arc length from top centre, clockwise
    if (s < h) return [s, r]; s -= h; if (s < a) { const q = PI / 2 - s / r; return [h + r * Math.cos(q), r * Math.sin(q)]; } s -= a; if (s < SL) return [h - s, -r]; s -= SL; if (s < a) { const q = -PI / 2 - s / r; return [-h + r * Math.cos(q), r * Math.sin(q)]; } return [-h + s - a, r]; };
  const R = rng(11), seats = [];
  ROWS.forEach((r, i) => { const P = per[i]; for (let j = 0; j < n[i]; j++) { const f = (j + (i % 2 ? .5 : 0)) / n[i]; const [x, y] = at(r, f * P), d = Math.min(f, 1 - f) * 2; seats.push({ x, y, row: i, d, ours: i === 0 && j === 0, key: d + i * .010 + (R() - .5) * .016 }); } });
  seats.forEach(s => { if (s.ours) s.key = -1; }); seats.sort((a, b) => a.key - b.key);
  const inv = y => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; FCOUNT(m) < y ? lo = m : hi = m; } return (lo + hi) / 2; };
  const o = seats[0], far = Math.max(...seats.map(s => Math.hypot(s.x - o.x, s.y - o.y)));
  seats.forEach((s, k) => { s.t = k === 0 ? T0 : k === SEATS - 1 ? T1 : T0 + (T1 - T0) * inv(k / (SEATS - 1)); s.app = 5.71 + .62 * Math.pow(Math.hypot(s.x - o.x, s.y - o.y) / far, .62); s.hold = smooth(seg(k, SEATS - 60, SEATS - 12)); });
  return { seats, n };
})();
const litCount = t => { const s = venueData.seats; let lo = 0, hi = SEATS; while (lo < hi) { const m = (lo + hi) >> 1; s[m].t <= t + 1e-9 ? lo = m + 1 : hi = m; } return lo; };
function counterCells(t) {                                 // odometer driven by the same seat times
  const n = litCount(t); let v = n; if (n < SEATS) { const next = venueData.seats[n].t, d = Math.min(.085, next - (n ? venueData.seats[n - 1].t : 0)); v = n + smooth((t - (next - d)) / d); }   // lands on n+1 exactly as seat n+1 lights
  const o = v % 10, t10 = Math.floor(v / 10) % 10 + clamp(o - 9), o10 = (v / 10) % 10, t100 = Math.floor(v / 100) + (o10 >= 9.9 ? clamp(o - 9) : 0); return [t100, t10, o];
}
const PULSE = `float bump(float x,float r,float d){ return x<=0.?0.:(x<r?smoothstep(0.,r,x):exp(-(x-r)/d)); }`;
const venue = new THREE.Group(), scVenue = new THREE.Scene(); scVenue.add(venue);
const uVT = { value: 0 };
const seatMesh = (() => {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position);
  const s = venueData.seats.slice(1), f = (n, fn) => new THREE.InstancedBufferAttribute(new Float32Array(s.flatMap(fn)), n);
  g.setAttribute('aP', f(4, v => [v.x, v.y, v.t, v.app])); g.setAttribute('aC', f(4, v => [...hex(ROWCOL[v.row]), v.hold])); g.instanceCount = s.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: uVT, uOff: { value: V3(C.seat) } },
    vertexShader: `attribute vec4 aP,aC; uniform float uT; varying vec2 p; varying vec3 vC; varying float vL,vG; ${PULSE}
      float spr(float t){ return t<=0.?0.:1.-exp(-10.9*t)*(cos(12.57*t)+.87*sin(12.57*t)); }
      void main(){ float x=uT-aP.z; float k=spr(uT-aP.w)*(1.+.4*bump(x,.06,.11)); vL=smoothstep(0.,.045,x); vG=bump(x,.05,mix(.20,.85,aC.w))+.13*vL; vC=aC.rgb; p=position.xy*4.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(aP.xy+p*${SR}*k,0.,1.); }`,
    fragmentShader: `varying vec2 p; varying vec3 vC; varying float vL,vG; uniform vec3 uOff;
      void main(){ float d=length(p), w=fwidth(d)*.75; float a=1.-smoothstep(1.-w,1.+w,d); vec3 c=mix(uOff,vC,vL); c=mix(c,vec3(1.),.35*clamp(vG-.13,0.,1.)*vL);
        float h=exp(-d*d*.42)*(1.-smoothstep(3.,4.,d))*vG*.75; gl_FragColor=vec4(c*a+vC*h*(1.-a),a); }`, ...PRE })); m.frustumCulled = false; m.renderOrder = 1; return m;
})();
const ours = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uT: uVT, uK: { value: 0 }, uDraw: { value: 0 }, uRot: { value: 0 }, uC: { value: V3(C.lime) }, uInk: { value: V3(C.ink) } },
  vertexShader: `uniform float uT,uK; varying vec2 p; varying float vG; ${PULSE} void main(){ float x=uT-${T0.toFixed(3)}; vG=bump(x,.05,.25)+.13*step(0.,x); p=position.xy*4.; gl_Position=projectionMatrix*modelViewMatrix*vec4(vec2(0.,${ROWS[0]}.)+p*${SR}*uK*(1.+.4*bump(x,.06,.13)),0.,1.); }`,
  fragmentShader: `varying vec2 p; varying float vG; uniform vec3 uC,uInk; uniform float uDraw,uRot;
    float sg(vec2 q,vec2 a,vec2 b){ vec2 u=q-a,v=b-a; return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.)); }
    void main(){ float d=length(p), w=fwidth(d)*.75; float a=1.-smoothstep(1.-w,1.+w,d);
      float c=cos(uRot), s=sin(uRot); vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); vec2 A=vec2(-.40,-.01),B=vec2(-.115,-.29),E=vec2(.41,.285);
      float l1=.40,l2=.78, k=uDraw*(l1+l2); float m=9.; if(uDraw>0.) m=sg(q,A,mix(A,B,clamp(k/l1,0.,1.))); if(k>l1) m=min(m,sg(q,B,mix(B,E,clamp((k-l1)/l2,0.,1.))));
      vec3 col=mix(uC,uInk,1.-smoothstep(.082-w,.082+w,m)); float h=exp(-d*d*.42)*(1.-smoothstep(3.,4.,d))*vG*.75; gl_FragColor=vec4(col*a+uC*h*(1.-a),a); }`, ...PRE })); ours.frustumCulled = false; ours.renderOrder = 3;
// counter lives on a plane inside the venue, so it shares every camera move
const CW = 900, CH = 420, ck = Math.max(1.5, 1.35 * S), cntC = makeCanvas(CW * ck, CH * ck), cntG = cntC.getContext('2d', CPU), cntTex = canvasTexture(cntC, true);
const counter = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.ShaderMaterial({ vertexShader: FACE_VERT, fragmentShader: `uniform sampler2D m; uniform float a; varying vec2 vUv; void main(){ gl_FragColor=texture2D(m,vUv,-.6)*a; }`, uniforms: { m: { value: cntTex }, a: { value: 1 } }, ...PRE })); counter.renderOrder = 2;
let cntKey = null;
function drawCounter(t) {
  const cells = counterCells(t), key = cells.map(v => v.toFixed(4)).join(); if (key === cntKey) return; cntKey = key; const g = cntG;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, cntC.width, cntC.height); g.setTransform(cntC.width / CW, 0, 0, cntC.height / CH, 0, 0);
  rollLine(g, cells, CW / 2, 262, 252, { fill: '#fff', align: 'center', track: -.035, roll: .52 }); text(g, 'Tickets sold', CW / 2, 338, 44, { wt: 600, track: -.025, align: 'center', fill: '#C9C4FF' }); cntTex.needsUpdate = true;
}
// stadium that opens from the centre at 8.80 – same shape as the rows, drawn in the venue plane
const opener = new THREE.Mesh(new THREE.PlaneGeometry(5200, 3600), new THREE.ShaderMaterial({ uniforms: { uR: { value: new THREE.Vector3() }, a: { value: V3(C.teal) }, b: { value: V3(C.lime) }, c: { value: V3(C.bg) } },
  vertexShader: `varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 p; uniform vec3 uR,a,b,c; float cov(float r){ float h=${(SL / 2).toFixed(1)}*clamp(r/${ROWS[0]}.,0.,1.); float d=length(vec2(max(abs(p.x)-h,0.),p.y))-r, w=fwidth(d)*.75; return r<=0.?0.:1.-smoothstep(-w,w,d); }
    void main(){ float x=cov(uR.x),y=cov(uR.y),z=cov(uR.z); vec4 o=vec4(a,1.)*x; o=mix(o,vec4(b,1.),y); o=mix(o,vec4(c,1.),z); gl_FragColor=o; }`, ...PRE })); opener.renderOrder = 6;
venue.add(seatMesh, ours, opener); scVenue.add(counter);
const venueBg = fsQuad(`varying vec2 vUv; uniform vec3 v,n,g; uniform float m,l; void main(){ vec2 q=(vUv-.5)*vec2(1.7778,1.); float d=length(q*vec2(.78,1.)); vec3 c=mix(n,g,exp(-d*d*4.6)*(.62+.38*l)); c*=1.-.22*smoothstep(.55,1.05,d); gl_FragColor=vec4(mix(v,c,m),1.); }`, { v: { value: V3(C.violet) }, n: { value: V3(C.navy) }, g: { value: V3(C.glow) }, m: { value: 0 }, l: { value: 0 } }, OFF);

const ZOOMOUT = bezier(.46, .02, .16, 1), OPEN = bezier(.50, 0, .32, 1);
function sceneVenue(t) {
  setZoom(1); uVT.value = t;
  const p = ZOOMOUT(seg(t, 5.70, 6.72)), z0 = DISC / SR, drift = 1 + .045 * seg(t, 5.0, 5.72), z = Math.exp(lerp(Math.log(z0 * drift), Math.log(1.0), p)) * (1 + .022 * smooth(seg(t, 6.5, 8.9)));
  const rot = 20 * DEG * (1 - ZOOMOUT(seg(t, 5.70, 6.66))), g = p, out = EIN(seg(t, 8.80, 9.32));
  const dark = smooth(seg(t, 5.74, 6.36)); venueBg.u.m.value = dark; const c0 = hex('#8C85FF'), c1 = hex(C.seat); seatMesh.material.uniforms.uOff.value.set(...c0.map((v, i) => lerp(v, c1[i], smooth(dark * 1.05))));   // always a step lighter than the background
  venueBg.u.l.value = litCount(t) / SEATS; pass(venueBg, camFS);
  // our seat travels monotonically from the frame centre to the top of the ring while everything scales around it
  const sy = ROWS[0] * (g - z), zt = z * (1 + .42 * out);
  venue.scale.setScalar(zt); venue.rotation.set(-.42 * out, 0, rot); venue.position.set(-Math.sin(rot) * sy, Math.cos(rot) * sy, 0); if (t >= 6.72) venue.position.set(0, 0, 0); venue.position.y += -30 * out; venue.position.z = 160 * out;
  ours.material.uniforms.uK.value = spring(t - 4.82, .17); ours.material.uniforms.uDraw.value = EIO(seg(t, 4.90, 5.14)); ours.material.uniforms.uRot.value = -rot * (1 - smooth(seg(t, 5.70, 6.0)));
  seatMesh.visible = t > 5.7; counter.visible = t > 5.90;
  if (counter.visible) {                                   // same camera as the venue, but held inside the frame while we are still close
    drawCounter(t); counter.material.uniforms.a.value = smooth(seg(t, 5.90, 6.06)); const px = venue.position.x, py = venue.position.y, k = lerp(smin(zt, 1.3, .5), zt, smooth(seg(t, 6.7, 7.5)));
    counter.position.set(px * clamp(1.6 / zt), -smin(-py, 268, 90), venue.position.z); counter.scale.setScalar(k); counter.rotation.copy(venue.rotation);
  }
  opener.visible = t > 8.8; if (opener.visible) { const R = d => 1650 * OPEN(seg(t, 8.80 + d, 9.17 + d)); opener.material.uniforms.uR.value.set(R(0), R(.055), R(.11)); }
  if (t < 5.74 && t > 4.84) front.draw('ok' + t, g => drawSuccess(g, t));
  pass(scVenue);
}
const EIN = bezier(.5, 0, .7, .6), smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// ten thin rays and expanding rings around the check mark
function drawSuccess(g, t) {
  g.strokeStyle = '#fff'; g.lineCap = 'round';
  const p = seg(t, 4.88, 5.46); if (p > 0 && p < 1) { const a = EO(p), b = EO(seg(p, .10, 1)); for (let i = 0; i < 10; i++) { const an = (i / 10) * TAU - PI / 2 + .16, r0 = 178 + 212 * b, r1 = 178 + (i % 2 ? 236 : 300) * a; if (r1 - r0 < 1) continue; g.globalAlpha = .95 * (1 - smooth(seg(p, .45, 1))); g.lineWidth = 3.4; g.beginPath(); g.moveTo(960 + Math.cos(an) * r0, 540 + Math.sin(an) * r0); g.lineTo(960 + Math.cos(an) * r1, 540 + Math.sin(an) * r1); g.stroke(); } }
  [[4.86, .72, 5], [4.99, .72, 3.6], [5.13, .60, 2.6]].forEach(([t0, d, lw], i) => { const q = seg(t, t0, t0 + d); if (q <= 0 || q >= 1) return; const r = 140 + 1040 * RING(q); g.globalAlpha = (.75 - .15 * i) * (1 - smooth(seg(q, .70, 1)) * .8); g.lineWidth = lw * (1 - .4 * q); g.beginPath(); g.arc(960, 540, r, 0, TAU); g.stroke(); });
  g.globalAlpha = 1;
}
const RING = bezier(.22, .5, .62, .92);
