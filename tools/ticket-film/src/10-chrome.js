// ───────────────────────── chrome object ─────────────────────────
// closed twisted ribbon: 90 thin ribs swept along a loop that morphs circle → triangle → figure eight.
// Geometry lives entirely in the vertex shader, so any t gives the same surface.
const RIBS = 90, RS = 23, VS = 256;
const CHROME_SURF = /* glsl */`
  uniform float uTri, uEight, uTwist, uFlow, uSX, uSY;
  const float PI2=6.28318530718, SZ=.55, GD=.105;
  vec3 curve(float th){
    float c=cos(th), s=sin(th);
    vec2 q=vec2(c+uTri*cos(2.*th), s-uTri*sin(2.*th))*(1.-.42*uTri);
    float ph=uEight*PI2*.25*(1.-c);
    q.x*=1.+.03*uEight; q.y*=1.+.18*uEight;
    return vec3(q.x, q.y*cos(ph), q.y*sin(ph)*mix(1.,SZ,uEight));
  }
  vec3 wdir(float th){ float ph=uEight*PI2*.25*(1.-cos(th)); return normalize(vec3(0.,-sin(ph),cos(ph)/mix(1.,SZ,uEight))); }
  float groove(float x){ float y=clamp(1.-pow(abs(x),4.2),0.,1.); return GD*(1.-pow(y,.45)); }
  vec3 surf(float u, float v, float g){
    float th=PI2*u; const float e=.006;
    vec3 T=normalize(curve(th+e)-curve(th-e)); vec3 N=normalize(cross(T,wdir(th))); vec3 B=cross(N,T);
    float tw=uTwist+PI2*.5*2.*u; float ca=cos(tw), sa=sin(tw), k=1.-.17*uEight;
    vec2 q=vec2((uSX*k-g)*cos(v),(uSY*k-g)*sin(v));
    q=vec2(ca*q.x-sa*q.y, sa*q.x+ca*q.y);
    return curve(th)+N*q.x+B*q.y;
  }
  float uOf(vec2 a, out float x){ float rib=floor(a.x); x=(a.x-rib)*2.-1.; return (rib+.5+x*.47)/${RIBS}.+uFlow; }`;
const CHROME_VERT = CHROME_SURF + /* glsl */`
  attribute vec2 a;                 // a.x = rib index + profile coord, a.y = angle round the section
  varying vec3 vP; varying vec2 vR; varying float vI;
  void main(){
    float x, u=uOf(a,x); vR=vec2(x,a.y); vI=floor(a.x);
    vec4 mv=modelViewMatrix*vec4(surf(u,a.y,groove(x)),1.); vP=mv.xyz; gl_Position=projectionMatrix*mv;
  }`;
const CHROME_FRAG = /* glsl */`
  precision highp float;` + CHROME_SURF + /* glsl */`
  uniform vec3 uBase; uniform float uPhase; uniform mat3 normalMatrix;
  varying vec3 vP; varying vec2 vR; varying float vI;
  float box(float x,float a,float b,float s){ return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x)); }
  vec3 film(float x){               // cyclic teal → white → pink → violet
    x=fract(x)*4.; vec3 a=vec3(.20,.93,.82), b=vec3(1.), c=vec3(1.,.47,.79), d=vec3(.40,.30,1.);
    vec3 r=mix(a,b,smoothstep(0.,1.,x)); r=mix(r,c,smoothstep(1.,2.,x)); r=mix(r,d,smoothstep(2.,3.,x)); return mix(r,a,smoothstep(3.,4.,x));
  }
  vec3 studio(vec3 d){              // black room, hard-edged softboxes
    float az=atan(d.x,d.z), el=asin(clamp(d.y,-1.,1.)); vec3 c=vec3(.010,.010,.028); float wa=min(.8*fwidth(az),.5), we=min(.8*fwidth(el),.5);   // analytic filter width
    c+=vec3(1.60)*box(el,.36,1.15,.03+we)*box(az,-1.6,.85,.05+wa);
    c+=vec3(1.45)*box(el,-.20,.13,.025+we)*box(az,-1.05,.60,.04+wa);
    c+=vec3(.30,1.18,1.05)*box(az,-1.85,-1.22,.05+wa)*box(el,-.85,.55,.06+we);
    c+=vec3(1.30,.52,.95)*box(az,.90,1.34,.05+wa)*box(el,-.65,.75,.06+we);
    c+=vec3(.46,.38,1.30)*box(el,-1.05,-.48,.07+we)*box(az,-1.0,1.7,.10+wa);
    c+=vec3(1.3)*box(az,1.62,1.80,.03+wa)*box(el,-.9,1.,.05+we);
    return c;
  }
  void main(){
    // exact per-pixel normal from the analytic surface – no interpolation artefacts in the reflections
    float x=clamp(vR.x,-.985,.985), v0=vR.y, u=(vI+.5+x*.47)/${RIBS}.+uFlow, du=.47/${RIBS}., g=groove(x);
    vec3 dv=surf(u,v0+.03,g)-surf(u,v0-.03,g);
    vec3 su=(surf(u+.002,v0,g)-surf(u-.002,v0,g))*(du/.004), sg=(surf(u,v0,g+.03)-surf(u,v0,g-.03))/.06;
    vec3 dx=su+sg*(groove(min(x+.02,1.))-groove(max(x-.02,-1.)))/(min(x+.02,1.)-max(x-.02,-1.));
    vec3 n=normalize(normalMatrix*cross(dv,dx)), v=normalize(-vP); if(dot(n,v)<0.) n=-n;
    vec3 r=reflect(-v,n); float nv=clamp(dot(n,v),0.,1.);
    vec3 e=studio(r);
    float back=smoothstep(-.05,-.7,r.z); e=mix(e,uBase*.50+e*.35,back*.7);      // rims pick up the ticket
    vec3 f=film(nv*.95+1.1*u+.10*sin(v0)+uPhase);
    float fr=pow(1.-nv,3.);
    vec3 c=e*mix(vec3(1.),f*1.15,.34)+f*(.04+.36*fr);
    float ao=mix(.06,1.,smoothstep(0.,.78,1.-g/GD)); c*=ao;
    c=mix(c,smoothstep(0.,1.,c),.5)*1.05;
    gl_FragColor=vec4(min(c,1.),1.);
  }`;
const chromeGeo = (() => {
  const nx = RS, nv = VS, pos = [], idx = [];
  for (let r = 0; r < RIBS; r++) for (let i = 0; i < nx; i++) { const x = Math.sin((i / (nx - 1) - .5) * PI) * .5 + .5; for (let j = 0; j <= nv; j++) pos.push(r + Math.min(x, .99999), j / nv * TAU); }
  for (let r = 0; r < RIBS; r++) for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nv; j++) { const a = (r * nx + i) * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(pos), 2));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.length / 2 * 3), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); return g;
})();
function makeChrome(base) {
  const u = { uTri: { value: 0 }, uEight: { value: 0 }, uTwist: { value: 0 }, uFlow: { value: 0 }, uSX: { value: .40 }, uSY: { value: .20 }, uBase: { value: V3(base) }, uPhase: { value: 0 } };
  const m = new THREE.Mesh(chromeGeo, new THREE.ShaderMaterial({ vertexShader: CHROME_VERT, fragmentShader: CHROME_FRAG, uniforms: u, side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending, depthTest: true, depthWrite: true }));
  m.frustumCulled = false; m.u = u; return m;
}
// morph + spin as a pure function of time; `o` offsets the phase so each ticket shows a different shape
function poseChrome(m, t, o = 0) {
  const x = t + o, tri = smoother(seg(x, .30, 1.15)) * (1 - smoother(seg(x, 1.75, 2.55))), eight = smoother(seg(x, 1.90, 2.95)) * (1 - smoother(seg(x, 5.0, 6.0)));
  m.u.uTri.value = .22 * tri; m.u.uEight.value = eight;
  m.u.uTwist.value = .5 + x * 1.15; m.u.uFlow.value = x * .022; m.u.uPhase.value = x * .10;
  // spin about the view axis, easing into an upright eight; tilt stays small enough for the silhouette to read
  const rz = lerp(.35 + x * .55, PI / 2 + .30 * Math.sin(x * 1.5 - 4.6), eight);
  const k = 1 - .62 * eight;
  m.rotation.set((-.34 + .20 * Math.sin(x * 1.25 + .4)) * k, .34 * Math.sin(x * 1.05 + 1.1) * k, rz, 'XYZ');
}
