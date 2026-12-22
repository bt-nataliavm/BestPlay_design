// ───────────────────────── the ticket ─────────────────────────
const TW = 540, TH = 864, TEAR = 652, OBJ_Y = 368, NOTCH = 23, TR = 42;
function ticketPath(g) {
  g.beginPath(); g.moveTo(TR, 0); g.lineTo(TW - TR, 0); g.arcTo(TW, 0, TW, TR, TR);
  g.lineTo(TW, TEAR - NOTCH); g.arc(TW, TEAR, NOTCH, -PI / 2, PI / 2, true);
  g.lineTo(TW, TH - TR); g.arcTo(TW, TH, TW - TR, TH, TR); g.lineTo(TR, TH); g.arcTo(0, TH, 0, TH - TR, TR);
  g.lineTo(0, TEAR + NOTCH); g.arc(0, TEAR, NOTCH, PI / 2, -PI / 2, true); g.lineTo(0, TR); g.arcTo(0, 0, TR, 0, TR); g.closePath();
}
function barcode(g, x, y, w, h, seed, fill) {
  const r = rng(seed), bars = []; let n = 0; while (n < 62) { const a = 1 + Math.floor(r() * 3), b = 1 + Math.floor(r() * 2.4); bars.push([n, a]); n += a + b; }
  const last = bars[bars.length - 1], tot = last[0] + last[1]; g.fillStyle = fill; bars.forEach(([p, a]) => g.fillRect(x + p / tot * w, y, a / tot * w, h));
}
function drawTicketFace(k, { base, ink }) {
  const c = makeCanvas(TW * k, TH * k), g = c.getContext('2d', CPU); g.scale(c.width / TW, c.height / TH);
  g.save(); ticketPath(g); g.clip();
  g.fillStyle = base; g.fillRect(0, 0, TW, TEAR + .5); g.fillStyle = '#FFFFFF'; g.fillRect(0, TEAR, TW, TH - TEAR);
  g.save(); g.beginPath(); g.rect(0, 0, TW, TEAR); g.clip(); g.strokeStyle = mixHex(base, '#FFFFFF', .20); g.lineWidth = 1.35;
  for (let r = 24; r < 560; r += 12.5) { g.beginPath(); g.arc(TW / 2, OBJ_Y, r, 0, TAU); g.stroke(); } g.restore();
  const m = 34, es = 100 * (TW - m * 2) / measure(FILM.EVENT, 100, 700, -.045);
  text(g, FILM.EVENT, m - 3, 112, es, { fill: ink, track: -.045 });
  text(g, FILM.CITY, m, 158, 27, { wt: 600, track: -.02, fill: ink }); text(g, FILM.DATE, TW - m, 158, 27, { wt: 600, track: -.02, align: 'right', fill: ink });
  text(g, 'General admission', m, TEAR - 32, 27, { wt: 600, track: -.02, fill: ink }); text(g, FILM.TIME, TW - m, TEAR - 32, 27, { wt: 600, track: -.02, align: 'right', fill: ink });
  barcode(g, m, TEAR + 46, 246, 118, 7, C.ink); text(g, FILM.CUR + FILM.PRICE, TW - m, TEAR + 137, 92, { align: 'right', fill: C.ink });
  g.restore();
  g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = 4.2; g.strokeStyle = '#000'; g.setLineDash([6.5, 11.4]);
  g.beginPath(); g.moveTo(NOTCH + 15, TEAR); g.lineTo(TW - NOTCH - 12, TEAR); g.stroke(); return c;
}
// analytic soft shadow of a rounded box
const shadowMat = () => new THREE.ShaderMaterial({
  vertexShader: `varying vec2 p; uniform vec2 uSize; uniform float uSig; void main(){ vec2 h=uSize*.5+uSig*3.; p=position.xy*2.*h; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.); }`,
  fragmentShader: `varying vec2 p; uniform vec2 uSize; uniform float uSig,uR,uA; uniform vec3 uC;
    vec4 erf(vec4 x){ vec4 s=sign(x),a=abs(x); x=1.+(.278393+(.230389+.078108*(a*a))*a)*a; x*=x; return s-s/(x*x); }
    float gx(float x,float y,float s,float c,vec2 h){ float d=min(h.y-c-abs(y),0.); float k=h.x-c+sqrt(max(0.,c*c-d*d)); vec2 i=.5+.5*erf((x+vec4(-k,k,0.,0.))*(.70710678/s)).xy; return i.y-i.x; }
    void main(){ vec2 h=uSize*.5; float lo=p.y-h.y, hi=p.y+h.y, s=clamp(-3.*uSig,lo,hi), e=clamp(3.*uSig,lo,hi), st=(e-s)/8., y=s+st*.5, v=0.;
      for(int i=0;i<8;i++){ v+=gx(p.x,p.y-y,uSig,uR,h)*exp(-y*y/(2.*uSig*uSig))/(uSig*2.5066)*st; y+=st; }
      float a=v*uA; gl_FragColor=vec4(uC*a,a); }`,
  uniforms: { uSize: { value: new THREE.Vector2(TW, TH) }, uSig: { value: 40 }, uR: { value: 40 }, uA: { value: .25 }, uC: { value: V3('#1B1650') } }, ...PRE, side: THREE.DoubleSide,
});
const unitPlane = new THREE.PlaneGeometry(1, 1);
const FACE_VERT = `varying vec2 vUv; varying vec3 vN; void main(){ vUv=uv; vN=normalize(normalMatrix*vec3(0.,0.,1.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;

// object shadow on the card: orthographic silhouette of the live geometry, blurred
const shCam = new THREE.OrthographicCamera(-2.1, 2.1, 2.1, -2.1, -10, 10);
const SHR = 256, shA = RT(SHR, SHR, { type: THREE.UnsignedByteType, depthBuffer: false }), shB = RT(SHR, SHR, { type: THREE.UnsignedByteType });
const shMat = new THREE.ShaderMaterial({ vertexShader: CHROME_VERT, fragmentShader: `void main(){ gl_FragColor=vec4(1.); }`, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
const shMesh = new THREE.Mesh(chromeGeo, shMat); shMesh.frustumCulled = false; const shScene = new THREE.Scene(); shScene.add(shMesh);
const blurPass = fsQuad(`uniform sampler2D m; uniform vec2 d; varying vec2 vUv; void main(){ float s=0.,w=0.; for(int i=-12;i<=12;i++){ float k=exp(-float(i*i)/50.); s+=k*texture2D(m,vUv+d*float(i)).r; w+=k; } gl_FragColor=vec4(s/w); }`, { m: { value: null }, d: { value: new THREE.Vector2() } }, OFF);
function bakeObjectShadow(tk) {
  shMat.uniforms = tk.chrome.u; shMat.uniformsNeedUpdate = true; shMesh.rotation.copy(tk.chrome.rotation);
  const run = (s, c, rt) => { renderer.setRenderTarget(rt); renderer.render(s, c); };
  renderer.setClearColor(0, 0); renderer.setRenderTarget(shA); renderer.clear(); run(shScene, shCam, shA);
  blurPass.u.m.value = shA.texture; blurPass.u.d.value.set(1.6 / SHR, 0); run(blurPass, camFS, shB);
  blurPass.u.m.value = shB.texture; blurPass.u.d.value.set(0, 1.6 / SHR); run(blurPass, camFS, tk.shRT);
}
function makeTicket(style, res, order) {
  const grp = new THREE.Group(), o = order * 10, tk = { grp, style };
  tk.shadow = new THREE.Mesh(unitPlane, shadowMat()); tk.shadow.renderOrder = o; tk.shadow.frustumCulled = false; grp.add(tk.shadow);
  tk.shadow2 = new THREE.Mesh(unitPlane, shadowMat()); tk.shadow2.renderOrder = o; tk.shadow2.frustumCulled = false; grp.add(tk.shadow2);
  tk.shRT = RT(SHR, SHR, { type: THREE.UnsignedByteType });
  tk.face = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), new THREE.ShaderMaterial({
    vertexShader: FACE_VERT, uniforms: { m: { value: canvasTexture(drawTicketFace(res, style), true) }, sh: { value: tk.shRT.texture }, uShA: { value: .42 }, uShC: { value: V3(mixHex(style.base, '#0A0630', .78)) }, uSheen: { value: 0 } },
    fragmentShader: `uniform sampler2D m, sh; uniform float uShA,uSheen; uniform vec3 uShC; varying vec2 vUv; varying vec3 vN;
      void main(){ vec4 c=texture2D(m,vUv,-.9); vec2 p=vec2((vUv.x-.5)*${TW}.,(1.-vUv.y)*${TH}.-${OBJ_Y}.);
        vec2 q=(p-vec2(16.,34.))/vec2(${(2.1 * 148 * 2).toFixed(1)}); q.y=-q.y; q+=.5; float s=0.; if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))) s=texture2D(sh,q).r;
        c.rgb=mix(c.rgb,uShC*c.a,s*uShA*c.a);
        float g=dot(vUv-.5,normalize(vec2(-.55,1.)))+uSheen; c.rgb+=c.a*vec3(1.)*(.085*exp(-g*g*9.)-.02);
        gl_FragColor=c; }`, ...PRE }));
  tk.face.renderOrder = o + 1; grp.add(tk.face);
  tk.chrome = makeChrome(style.base); tk.chrome.renderOrder = o + 2; tk.chrome.scale.setScalar(148); tk.chrome.position.set(0, TH / 2 - OBJ_Y, 118); tk.chrome.onBeforeRender = () => renderer.clearDepth(); grp.add(tk.chrome);
  tk.elev = 1; tk.pose = (t, phase) => { poseChrome(tk.chrome, t, phase); };
  tk.setShadow = (e, a = 1) => {           // e = height above the page, 0…1+
    const u = tk.shadow.material.uniforms, v = tk.shadow2.material.uniforms;
    u.uSize.value.set(TW * .94, TH * .94); u.uSig.value = 20 + 34 * e; u.uA.value = .30 * a; tk.shadow.position.set(6 * e, -44 * e, -1);
    v.uSize.value.set(TW * .99, TH * .99); v.uSig.value = 9; v.uA.value = .13 * a; tk.shadow2.position.set(0, -7, -1);
  };
  tk.setShadow(1); return tk;
}
