// ───────────────────────── scene 5: sold out ─────────────────────────
const TB = 9.05, AW = 300, AH = 134;
function admitFace(base, ink) {
  const k = Math.max(2, 1.5 * S), c = makeCanvas(AW * k, AH * k), g = c.getContext('2d', CPU); g.scale(c.width / AW, c.height / AH);
  g.fillStyle = base; rr(g, 0, 0, AW, AH, 9); g.fill();
  g.globalCompositeOperation = 'destination-out'; const n = 9, st = AH / n; for (let i = 0; i < n; i++) for (const x of [0, AW]) { g.beginPath(); g.arc(x, (i + .5) * st, st * .31, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'source-over'; text(g, FILM.CODE, 24, 34, 19, { fill: ink, track: 0 }); text(g, FILM.DATE.toUpperCase(), 210, 34, 19, { fill: ink, track: 0, align: 'right' });
  const s = 186 / measure('ADMIT', 1, 700, -.035); text(g, 'ADMIT', 22, 78, 50, { fill: ink, track: -.03 }); text(g, 'ONE', 22, 120, 50, { fill: ink, track: -.03 });
  text(g, FILM.TIME, 210, 118, 24, { fill: ink, track: -.02, align: 'right' });
  g.fillStyle = ink; g.globalAlpha = .55; for (let y = 12; y < AH - 8; y += 9.5) { g.beginPath(); g.arc(226, y, 1.6, 0, TAU); g.fill(); } g.globalAlpha = 1;
  g.save(); g.translate(242, AH - 16); g.rotate(-PI / 2); barcode(g, 0, 0, AH - 32, 34, 23, ink); g.restore(); return canvasTexture(c, true);
}
const ADMIT = [['violet', C.violet, '#FFFFFF'], ['lime', C.lime, C.ink], ['teal', C.teal, C.ink], ['coral', C.coral, C.ink], ['pink', C.pink, C.ink]].map(([n, b, i]) => ({ n, base: b, tex: admitFace(b, i) }));
const scBurst = new THREE.Scene();
const BAND = 15 * DEG, LT = [1660, 912];                       // the lime ticket that turns into the first band
//  x, y (final centre) · scale · colour · rz at rest · tilt x/y · bend
const PASSES = [
  [240, 182, 1.08, 0, -14, .30, .38, .0042], [634, 142, .86, 3, 9, -.36, .30, -.0050], [1026, 158, .92, 1, -7, .40, -.28, .0052], [1398, 140, .88, 4, 12, -.28, -.36, -.0044], [1712, 214, 1.06, 2, -18, .32, .30, .0046],
  [1768, 548, .82, 3, 68, .22, .40, .0050], [LT[0], LT[1], 1.12, 1, 15, -.26, .24, -.0036], [1236, 924, .92, 0, -9, .34, -.32, .0050], [848, 930, .84, 4, 11, -.32, .34, -.0052], [486, 934, .94, 2, -12, .30, .26, .0044], [186, 852, 1.02, 3, 20, -.26, -.34, -.0046], [158, 512, .82, 1, -72, .24, .36, .0050],
].map(([x, y, s, c, rz, rx, ry, k], i) => {
  const base = ADMIT[c], u = { m: { value: base.tex }, uK: { value: k }, uSk: { value: 0 }, uBlank: { value: 0 }, uB: { value: V3(base.base) } }, r = rng(100 + i), grp = new THREE.Group();
  const sh = new THREE.Mesh(unitPlane, shadowMat()); sh.frustumCulled = false; sh.renderOrder = i; sh.material.uniforms.uSig.value = 20; sh.material.uniforms.uR.value = 10; sh.material.uniforms.uA.value = .20;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(AW, AH, 56, 8), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, ...PRE,
    vertexShader: `uniform float uK,uSk; varying vec2 vUv; varying vec3 vN,vP; void main(){ vUv=uv; float k=abs(uK)<1e-5?1e-5:uK; float x=position.x+uSk*position.y, a=x*k; vec3 p=vec3(sin(a)/k-uSk*position.y,position.y,(1.-cos(a))/k-9./max(abs(k)*900.,1.)*sign(k)); vec3 n=normalize(vec3(-sin(a),-uSk*sin(a),cos(a))); vN=normalize(normalMatrix*n); vec4 q=modelViewMatrix*vec4(p,1.); vP=q.xyz; gl_Position=projectionMatrix*q; }`,
    fragmentShader: `uniform sampler2D m; uniform vec3 uB; uniform float uBlank; varying vec2 vUv; varying vec3 vN,vP; void main(){ vec4 c=texture2D(m,vUv,-.6); vec3 n=normalize(vN); if(!gl_FrontFacing){ n=-n; c.rgb=uB*.86*c.a; } vec3 l=normalize(vec3(-.35,.75,.62)); float d=dot(n,l); float s=pow(max(dot(reflect(-l,n),normalize(-vP)),0.),18.);
      c.rgb=mix(c.rgb*(.80+.27*clamp(d,0.,1.))+c.a*vec3(1.)*(s*.26),uB*c.a,uBlank); gl_FragColor=vec4(min(c.rgb,vec3(c.a)),c.a); }` }));
  m.renderOrder = 20 + i; m.frustumCulled = false; scBurst.add(sh, m); return { m, sh, u, x: x - 960, y: 540 - y, s, rz, rx, ry, k, seed: [r(), r(), r(), r()], lime: i === 6 };
});
const TILT = PASSES.length;
function posePasses(t) {
  const x = t - TB; PASSES.forEach((q, i) => {
    const on = x > 0; q.m.visible = q.sh.visible = on; if (!on) return;
    const d = q.seed[0] * .05, b = EO(seg(x, d * .6, d * .6 + .72)) , e = Math.max(0, x - d), spin = 1 - b, dr = e * 7;
    const len = Math.hypot(q.x, q.y), px = q.x * b + q.x / len * dr, py = q.y * b + q.y / len * dr + 5 * Math.sin(1.6 * t + i) * b;
    const calm = q.lime ? smooth(seg(t, 10.0, 10.5)) : 0, osc = 1 - calm;
    const rz = (lerp(q.rz + (q.seed[1] - .5) * 14 * Math.sin(.9 * x + i) * b, 15, calm)) * DEG + spin * (q.seed[1] > .5 ? 3.4 : -3.4), rx = (q.rx + .34 * Math.sin(1.35 * x + q.seed[2] * 6)) * osc + spin * 4.2 * (q.seed[2] - .5), ry = (q.ry * .8 + .30 * Math.sin(1.15 * x + q.seed[3] * 6)) * osc + spin * 5 * (q.seed[3] - .5);
    if (q.lime) q.u.uBlank.value = smooth(seg(t, 10.33, 10.50));
    const s = q.s * lerp(.28, 1, EO(seg(x, 0, .55))), z = 40 + 120 * (1 - b);
    q.m.position.set(q.lime ? lerp(px, LT[0] - 960, calm) : px, q.lime ? lerp(py, 540 - LT[1], calm) : py, z * osc); q.m.rotation.set(rx, ry, rz); q.m.scale.setScalar(s);
    q.u.uK.value = q.k * (.66 + .30 * Math.sin(1.9 * x + i * 1.7)) * osc + spin * .004; q.u.uSk.value = .35 * Math.sin(1.2 * x + i) * osc;
    q.sh.position.set(q.m.position.x + 8, q.m.position.y - 34 * s, -20); q.sh.rotation.z = rz; q.sh.scale.setScalar(s); q.sh.material.uniforms.uSize.value.set(AW * .92 * Math.max(.2, Math.abs(Math.cos(ry))), AH * .9 * Math.max(.2, Math.abs(Math.cos(rx)))); q.sh.material.uniforms.uA.value = .22 * smooth(seg(x, .05, .4));
  });
}
const SAFE = { x0: 268, x1: 1652, y0: 322, y1: 768 };           // headline zone that must stay clear
const confetti = (() => {
  const N = 170, r = rng(77), a = [], b = [], c = [], cols = [C.violet, C.lime, C.teal, C.coral, C.pink, C.orange, C.lav].map(hex);
  while (a.length / 4 < N) { const x = -40 + r() * 2000, y = -40 + r() * 1160; if (x > SAFE.x0 && x < SAFE.x1 && y > SAFE.y0 && y < SAFE.y1) continue; const ty = r(); a.push(x - 960, 540 - y, ty < .42 ? 0 : ty < .78 ? 1 : 2, .7 + r() * .7); b.push(r(), r(), r(), r()); c.push(...cols[Math.floor(r() * cols.length)]); }
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); const at = (v, n) => new THREE.InstancedBufferAttribute(new Float32Array(v), n);
  g.setAttribute('aP', at(a, 4)); g.setAttribute('aS', at(b, 4)); g.setAttribute('aC', at(c, 3)); g.instanceCount = N;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uX: { value: 0 } }, ...PRE,
    vertexShader: `attribute vec4 aP,aS; attribute vec3 aC; uniform float uX; varying vec2 p; varying float vT,vL; varying vec3 vC;
      mat3 R(vec3 e){ vec3 c=cos(e),s=sin(e); return mat3(c.y*c.z,c.y*s.z,-s.y, s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y, c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y); }
      void main(){ vT=aP.z; vC=aC; p=position.xy; float e=max(uX-aS.x*.05,0.); float b=1.-exp(-(6.2+3.*aS.y)*e);
        vec2 h=(vT<.5?vec2(19.,4.8):vT<1.5?vec2(8.5):vec2(14.5))*aP.w; float w=1.+7.*(1.-b); vec3 an=vec3(aS.y*6.28+e*(1.+2.2*aS.z)*(aS.w>.5?1.:-1.)*w,aS.z*6.28+e*(.8+1.6*aS.w),aS.w*6.28+e*(aS.x-.5)*2.5);
        if(vT>.5&&vT<1.5) an.xy*=.15; mat3 m=R(an); vec3 q=m*vec3(p*h,0.); vL=.80+.28*abs((m*vec3(0.,0.,1.)).z);
        vec2 o=aP.xy*b+normalize(aP.xy)*e*9.+vec2(6.*sin(e*1.7+aS.z*6.),-e*9.)*b; gl_Position=projectionMatrix*modelViewMatrix*vec4(vec3(o,30.+90.*(aS.w-.5))+q*smoothstep(0.,.12,e),1.); }`,
    fragmentShader: `varying vec2 p; varying float vT,vL; varying vec3 vC; float star(vec2 q){ q.y-=.05; float a=atan(q.x,q.y), r=length(q), n=6.2831853/5.; a=mod(a+n*.5,n)-n*.5; vec2 s=r*vec2(cos(a),abs(sin(a))); vec2 A=vec2(1.,0.),B=.46*vec2(cos(n*.5),sin(n*.5)); vec2 e=B-A,w=s-A; return (e.x*w.y-e.y*w.x)/length(e); }
      void main(){ float d=vT<.5?max(abs(p.x),abs(p.y))-1.:vT<1.5?length(p)-1.:-star(p); if(vT>1.5) d=-d<0.?-d:-d; float w=fwidth(d)+1e-4; float a=vT>1.5?smoothstep(-w,w,star(p)*-1.*-1.):1.-smoothstep(-w,0.,d); gl_FragColor=vec4(vC*vL*a,a); }` }));
  m.frustumCulled = false; m.renderOrder = 15; scBurst.add(m); return m;
})();
const H5 = 322, L_SO = layout(FILM.HEAD2.join(' '), H5, 700, -.045), SOX = 960 - L_SO.w / 2 - 6, SOY = 628, outIdx = FILM.HEAD2[0].length + 1, OUTX = SOX + L_SO.glyphs[outIdx].x;
L_SO.glyphs = L_SO.glyphs.filter(q => q.ch !== ' ');
function sceneSoldOut(t) {
  const z = 1 + .016 * smooth(seg(t, 9.3, 10.9)); setZoom(1);
  if (t < 9.31) sceneVenue(t); else clearTo(C.bg);
  setZoom(z);
  if (t > TB) { posePasses(t); confetti.material.uniforms.uX.value = t - TB; pass(scBurst); }
  if (t > 9.0) front.draw('so' + (t > 9.98 ? z.toFixed(6) : t), g => withZoom(g, z, () => { flyText(g, L_SO, SOX, SOY, t, 9.04, .042); underline(g, OUTX + 6, SOY + 62, SOX + L_SO.w - OUTX - 34, t, 9.56); }));
  setZoom(1);
}

// ───────────────────────── scene 6: bands + logo ─────────────────────────
const bandPass = fsQuad(`varying vec2 vUv; uniform vec2 uT; uniform vec4 uB; uniform float uLen,uLo,uZ; uniform vec3 c0,c1,c2,c3;
  void main(){ vec2 p=vec2(vUv.x*1920.,(1.-vUv.y)*1080.); p=(p-vec2(960.,540.))/uZ+vec2(960.,540.)-uT; float s=${Math.sin(BAND).toFixed(6)}, c=${Math.cos(BAND).toFixed(6)}; float a=p.x*c-p.y*s, b=-p.x*s-p.y*c, w=.75*${(1 / S).toFixed(4)};
    float k0=(1.-smoothstep(uB.x-w,uB.x+w,b))*(smoothstep(-uLo-w,-uLo+w,b))*(1.-smoothstep(uLen-w,uLen+w,abs(a))); vec4 o=vec4(c0,1.)*k0;
    o=mix(o,vec4(c1,1.),1.-smoothstep(uB.y-w,uB.y+w,b)); o=mix(o,vec4(c2,1.),1.-smoothstep(uB.z-w,uB.z+w,b)); o=mix(o,vec4(c3,1.),1.-smoothstep(uB.w-w,uB.w+w,b)); gl_FragColor=o; }`,
  { uT: { value: new THREE.Vector2(...LT) }, uB: { value: new THREE.Vector4() }, uLen: { value: 0 }, uLo: { value: 0 }, uZ: { value: 1 }, c0: { value: V3(C.lime) }, c1: { value: V3(C.teal) }, c2: { value: V3(C.lav) }, c3: { value: V3(C.violet) } });
const SWEEP = bezier(.46, 0, .26, 1);
const L_LOGO = (() => { let s = 300; const w = measure(FILM.BRAND, s); if (w > 1380) s *= 1380 / w; return layout(FILM.BRAND, s); })();
function drawLogo(g, t) { flyText(g, L_LOGO, 960 - L_LOGO.w / 2, 540 + L_LOGO.size * .30, t >= 11.6 ? 99 : t, 10.88, Math.min(.05, .32 / Math.max(1, L_LOGO.glyphs.length - 1)), '#FFFFFF', .19); }
function sceneLogo(t) {
  if (t < 11.09) {
    sceneSoldOut(t); const u = bandPass.u, hw = AW / 2 * 1.12 - 4, hh = AH / 2 * 1.12 - 2, q = d => lerp(-330, 1420, SWEEP(seg(t, 10.50 + d, 10.89 + d)));
    u.uLen.value = lerp(hw, 2600, EIO(seg(t, 10.50, 10.78))); u.uLo.value = lerp(hh, 900, SWEEP(seg(t, 10.50, 10.72))); u.uB.value.set(lerp(hh, 1420, SWEEP(seg(t, 10.51, 10.86))), q(.06), q(.12), q(.18)); u.uZ.value = 1 + .016 * smooth(seg(t, 9.3, 10.9));
    if (t >= 10.5) pass(bandPass, camFS);
  } else clearTo(C.violet);
  if (t > 10.88) front.draw(t >= 11.6 ? 'logo' : 'lg' + t, g => drawLogo(g, t));
}
