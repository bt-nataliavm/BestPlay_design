/* Sprout, the first buddy (Figma "Buddy 01 · Sprout", 32799:17874): a puppet built from the designer's sprite parts (its "Animation
   Sprites": the feet, the body, the arms, the leaf skirt, the hood, the sprout, and a face kit of eyes and mouths), put together as
   Figma's "Assembled Preview" (32799:17906) has them, so it can move. Its five moods are the frame's States: Happy, Very Happy, Hungry,
   Sad and Sleep (the acts in sprout-acts.js). The pictures are app/assets/sprout/ (its README says where each came from).

     <Sprout act="happy" run=${n} onDone=${f} />   plays an act once (a new run plays it again), then idles; act null: idles
     <Sprout still="hungry" />                     a mood held still, as Figma draws it (and what reduced motion shows)

   Units are the pixels of the Assembled Preview (163.6 x 232.6): every part is placed with Figma's numbers, times --k (one unit, in CSS
   pixels, set by whoever draws it). The parts are bones in a tree, each turning and scaling about its own pivot:

     root (hops, leans on its feet) > spin > feet, torso (squash and stretch from the ground) > body, arms, skirt, head > face (the eyes,
     the mouth), stem > the two leaves; and beside the torso the extras (the sparkles, the Zzz, the thought bubble).

   How it moves is the app's own (Figma shows it still), in the way of hand-drawn animation: key poses with slow-in and slow-out between
   them (each act a timeline, sprout-acts.js), anticipation before a move and squash and stretch through it, and overlapping action
   after it: the leaves, the arms, the skirt and the head are on springs, pushed by how the body accelerates, so they lag, follow
   through and settle by themselves. Under it all it is alive: it breathes, blinks now and then and glances aside. With reduced motion
   nothing moves: an act shows its mood still for as long as it would have played. */
import { html, useRef, useEffect, useLayoutEffect } from "../../vendor/htm-preact.js";
import { reducedMotion } from "../core/platform.js";
import { ACTS, STILL } from "./sprout-acts.js";

export { ACTS };
const A = "assets/sprout/";
export const BOX = { w: 163.6, h: 232.6 };

// where each picture goes: [x, y, w, h] in units (Figma's numbers; the face kit on one box per eye and one for the mouth)
const EYE_L = [24.43, 84.79, 54, 68], EYE_R = [84.97, 84.79, 54, 68], MOUTH = [65.28, 126.97, 34, 30], SPROUT = [0, 0, 163.6, 88.2];
const PIC = {
  "foot-l": [30.8, 184.2, 43.6, 48.4], "foot-r": [87.8, 184.2, 43.6, 48.4],
  "arm-l": [0.4, 150.4, 43.6, 44.2], "arm-r": [118.4, 150.4, 43.6, 44.2],
  body: [23.8, 138.8, 112.8, 79.8], skirt: [11.8, 96, 145, 101.6], "skirt-shadow": [11.45, 101.48, 146.57, 107.43],
  head: [3.6, 62.2, 154.8, 109.8], stem: SPROUT, "leaf-l": SPROUT, "leaf-r": SPROUT,
  "bubble-cloud": [147.42, 33.23, 110.27, 84.54], "bubble-dot1": [172.13, 113.48, 18.99, 17.97], "bubble-dot2": [164.16, 128.19, 12.46, 11.84],
  "zzz-z1": [139.87, 87.02, 24.12, 29.31], "zzz-z2": [162.11, 66.44, 34.51, 40.75], "zzz-z3": [192.05, 41.49, 45.74, 52.18],
  "spark-s1": [-14.15, 60.73, 26.57, 34.36], "spark-s2": [-34.7, 73.21, 35.24, 31.71], "spark-s3": [-35.58, 98.46, 28.34, 18.65],
};
export const EYES = ["open", "look", "worried", "cry", "sparkle", "happy", "squint", "sleepy", "drowsy", "dizzy", "shut", "rest", "sad"];
export const MOUTHS = ["open", "grin", "o", "pout", "wail", "wavy", "line", "cat"];

// what each bone turns about, in units
const SPARK_C = [-11.97, 89.8];                 // the Very Happy sparkle's middle (Figma turns it -16.51 degrees; the right one mirrored)
const PIVOT = {
  root: [81.7, 232.6], spin: [81.7, 150], torso: [81.7, 218],
  "foot-l": [52.6, 186], "foot-r": [109.6, 186], "arm-l": [32.4, 160.4], "arm-r": [130, 160.4],
  skirt: [84.3, 104], head: [81.5, 166], face: [81.7, 128],
  "eye-l": [51.43, 122.79], "eye-r": [111.97, 122.79], mouth: [82.28, 130.97],
  stem: [82.29, 77.14], "leaf-l": [82, 56.86], "leaf-r": [82, 56.86],
  "spark-l": SPARK_C, "spark-r": SPARK_C,
  "s1-l": [8, 84], "s2-l": [-2, 92], "s3-l": [-9, 104], "s1-r": [8, 84], "s2-r": [-2, 92], "s3-r": [-9, 104],   // each stroke's inner end
  "bubble-cloud": [168, 110], "bubble-dot1": [181.6, 122.5], "bubble-dot2": [170.4, 134.1],
  "zzz-z1": [151.9, 101.7], "zzz-z2": [179.4, 86.8], "zzz-z3": [214.9, 67.6],
};
const MIRROR_X = 79.915;                        // the right sparkle is the left one mirrored about here (Figma's two boxes)

/* ---------- the markup: every part in place, each bone a full-size box turning about its pivot ---------- */
const u = (v) => `calc(${v} * var(--k))`;
const at = ([x, y, w, h]) => `left:${u(x)};top:${u(y)};width:${u(w)};height:${u(h)}`;
const pic = (name, file = name, box = PIC[name]) => html`<img class="sp-p" src=${A + file + ".webp"} alt="" draggable="false" decoding="async" style=${at(box)} />`;
const bone = (name, kids, cls = "") => html`<div class=${"sp-b" + (cls ? " " + cls : "")} data-b=${name} style=${`transform-origin:${u(PIVOT[name][0])} ${u(PIVOT[name][1])}`}>${kids}</div>`;
const eye = (side, box) => bone("eye-" + side, [
  ...EYES.map((e) => html`<img class="sp-p sp-v" data-v=${e} src=${A + `eye-${e}-${side}.webp`} alt="" draggable="false" style=${at(box)} />`),
  html`<img class="sp-p sp-v" data-v="lid" src=${A + `eye-lid-${side}.webp`} alt="" draggable="false" style=${at(box)} />`,
]);
const sparkle = (side) => bone("spark-" + side, ["s1", "s2", "s3"].map((s) => bone(`${s}-${side}`, pic("spark-" + s))));

function markup() {
  return bone("root", [
    bone("spin", [
      bone("foot-l", pic("foot-l")), bone("foot-r", pic("foot-r")),
      bone("torso", [
        pic("body"),
        bone("arm-l", pic("arm-l")), bone("arm-r", pic("arm-r")),
        bone("skirt", [pic("skirt-shadow"), pic("skirt")]),
        bone("head", [
          pic("head"),
          bone("face", [eye("r", EYE_R), bone("mouth", MOUTHS.map((m) => html`<img class="sp-p sp-v" data-v=${m} src=${A + "mouth-" + m + ".webp"} alt="" draggable="false" style=${at(MOUTH)} />`)), eye("l", EYE_L)]),
          bone("stem", [pic("stem"), bone("leaf-l", pic("leaf-l")), bone("leaf-r", pic("leaf-r"))]),
        ]),
      ]),
    ]),
    html`<div class="sp-b sp-fx">
      ${sparkle("l")}
      <div class="sp-b" style=${`transform-origin:${u(MIRROR_X)} 0;transform:scaleX(-1)`}>${sparkle("r")}</div>
      ${["bubble-dot2", "bubble-dot1", "bubble-cloud", "zzz-z1", "zzz-z2", "zzz-z3"].map((n) => bone(n, pic(n)))}
    </div>`,
  ]);
}

/* ---------- easing and timelines ---------- */
const PI2 = Math.PI * 2;
const EASE = {
  l: (t) => t,
  s: (t) => .5 - Math.cos(Math.PI * t) / 2,                                   // slow in, slow out (the default)
  io: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),      // a stronger slow in and out
  i: (t) => t * t * t,                                                        // gathering speed (a fall)
  o: (t) => 1 - Math.pow(1 - t, 3),                                           // losing it (a rise to the top of a hop)
  bk: (t) => { const c = 1.9, x = t - 1; return 1 + (c + 1) * x * x * x + c * x * x; },   // past the mark and back
  h: () => 0,                                                                 // holds, then jumps at the next key
};
/** a track's value at t: keys [t, v, ease], the ease of a key for the stretch that starts at it, as CSS does */
function value(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t < b[0]) return a[1] + (b[1] - a[1]) * EASE[a[2] || "s"]((t - a[0]) / (b[0] - a[0]));
  }
  return keys[keys.length - 1][1];
}
/** an act's eyes (i 1) or mouth (i 2) as a stepped track: its face keys [t, eyes, mouth], null keeping what was there */
function faceTrack(act, i) {
  const key = i === 1 ? "_eyes" : "_mouth";
  if (!act[key]) act[key] = [[0, "open"], ...(act.face || []).filter((f) => f[i] != null).map((f) => [f[0], f[i]])];
  return act[key];
}
/** a stepped track (the face, the extras): the value at t and when it took it */
function step(keys, t) {
  let v = keys[0][1], since = keys[0][0];
  for (const k of keys) { if (k[0] <= t) { if (k[1] !== v) since = k[0]; v = k[1]; } else break; }
  return [v, since];
}

// the channels a timeline writes: per bone x, y (units), r (degrees), sx, sy (scale); "arms" raise both arms (degrees, up and out),
// "leaves" droop both leaves (degrees, tips down); armL, armR, leafL, leafR one of them
const ZERO = () => ({ x: 0, y: 0, r: 0, sx: 1, sy: 1 });
const BONES = ["root", "spin", "torso", "foot-l", "foot-r", "arm-l", "arm-r", "skirt", "head", "face", "eye-l", "eye-r", "mouth", "stem", "leaf-l", "leaf-r"];
const ALIAS = { footL: "foot-l", footR: "foot-r", eyeL: "eye-l", eyeR: "eye-r" };

/** the keyed pose of an act at t (ms), added to the rest pose */
function keyed(act, t) {
  const p = {}, extra = { arms: 0, armL: 0, armR: 0, leaves: 0, leafL: 0, leafR: 0 };
  for (const b of BONES) p[b] = ZERO();
  if (act) for (const ch in act.tracks) {
    const v = value(act.tracks[ch], t), [b, c] = ch.split(".");
    if (c === undefined) extra[b] += v;
    else if (b === "eyes") { p["eye-l"][c] = v; p["eye-r"][c] = v; }
    else p[ALIAS[b] || b][c] = v;
  }
  return { p, extra };
}

/** breathing, swaying, glancing: the life under every act (w: how much of it) */
function idle(t, w, glance) {
  const b = Math.sin(PI2 * t / 3600);
  const lag = (ms, k = 1) => Math.sin(PI2 * (t - ms) / 3600 * k);
  return {
    torsoSy: 1 + .014 * b * w, torsoSx: 1 - .006 * b * w, headY: -.55 * lag(260) * w, headR: glance * -1.3,
    faceX: glance * 2.2, arms: 1.6 * lag(420) * w, leaves: (1.4 * lag(620) + .5 * Math.sin(PI2 * t / 2300)) * w,
    leafL: .7 * Math.sin(PI2 * t / 1900) * w, stemR: .9 * Math.sin(PI2 * t / 5200) * w,
  };
}

/* ---------- springs: what follows through ---------- */
// a damped spring pushed by a force; f: how fast it swings (Hz), z: how soon it settles (0 springy, 1 none)
const spring = (f, z) => ({ x: 0, v: 0, k: (PI2 * f) ** 2, c: 2 * z * PI2 * f });
function stepSpring(s, force, dt) { s.v += (-s.k * s.x - s.c * s.v + force) * dt; s.x += s.v * dt; }

/* ---------- the rig: draws the pose of the moment, on every frame while it is on screen ---------- */
function createRig(el) {
  const bones = {}, faces = { l: {}, r: {}, m: {} };
  el.querySelectorAll("[data-b]").forEach((n) => { bones[n.dataset.b] = n; });
  bones["eye-l"].querySelectorAll("[data-v]").forEach((n) => { faces.l[n.dataset.v] = n; });
  bones["eye-r"].querySelectorAll("[data-v]").forEach((n) => { faces.r[n.dataset.v] = n; });
  bones.mouth.querySelectorAll("[data-v]").forEach((n) => { faces.m[n.dataset.v] = n; });
  const written = {}, shown = { l: null, r: null, lidL: false, lidR: false, m: null };
  let k = el.clientWidth / BOX.w || 1;
  const ro = new ResizeObserver(() => { k = el.clientWidth / BOX.w || k; });
  ro.observe(el);

  const S = { leafL: spring(3.6, .2), leafR: spring(3.9, .2), armL: spring(2.8, .28), armR: spring(3, .28), skirt: spring(4.2, .3), head: spring(4.6, .42), stem: spring(2.6, .25) };
  let act = null, actT0 = 0, onDone = null, held = null, heldUntil = 0, raf = 0, t0 = performance.now(), last = 0, alive = true;
  let nextBlink = 1800 + Math.random() * 2400, blinkAt = -1, nextGlance = 4000 + Math.random() * 4000, glanceAt = -1, glanceDir = 1, idleW = 1;
  const zLast = [0, 0, 0];

  function write(name, x, y, r, sx, sy, o) {
    const n = bones[name];
    if (!n) return;
    const s = `translate(${(x * k).toFixed(2)}px,${(y * k).toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
    if (written[name] !== s) { n.style.transform = s; written[name] = s; }
    if (o !== undefined) { const os = o.toFixed(3); if (written[name + "o"] !== os) { n.style.opacity = os; written[name + "o"] = os; } }
  }
  function face(side, set, lid) {
    const f = faces[side], key = side === "m" ? "m" : side;
    if (shown[key] !== set) {
      if (shown[key] && f[shown[key]]) f[shown[key]].classList.remove("on");
      if (f[set]) f[set].classList.add("on");
      shown[key] = set;
    }
    if (side !== "m") {
      const lk = side === "l" ? "lidL" : "lidR";
      if (shown[lk] !== lid) { f.lid.classList.toggle("on", lid); shown[lk] = lid; }
    }
  }

  // where the head is, up and down, at t: what the springs feel (the body's lift and squash carry it)
  const headY = (a, t) => {
    const { p } = keyed(a, t);
    return p.root.y + p.torso.y - 52 * (p.torso.sy - 1) + p.head.y;
  };
  const headX = (a, t) => { const { p } = keyed(a, t); return p.root.x + p.torso.x + p.head.x + (p.root.r + p.spin.r) * 1.4 + p.head.r * .8; };
  const accel = (fn, a, t) => { const h = 12; return Math.max(-7000, Math.min(7000, (fn(a, t + h) - 2 * fn(a, t) + fn(a, t - h)) / (h * h / 1e6))); };

  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const t = now - t0, dt = Math.min(.05, Math.max(0, (t - last) / 1000));
    last = t;
    let ta = act ? t - actT0 : 0;
    if (act && ta >= act.ms) {
      const done = onDone;
      act = null; onDone = null; ta = 0;
      if (done) setTimeout(done, 0);
    }
    const { p, extra } = keyed(act, ta);
    // the idle is there under an act too, quieter
    idleW += ((act ? .35 : 1) - idleW) * Math.min(1, dt * 3);
    // a glance aside now and then, when nothing else is going on
    if (!act && t > nextGlance && glanceAt < 0) { glanceAt = t; glanceDir = Math.random() < .5 ? -1 : 1; }
    let glance = 0;
    if (glanceAt >= 0) {
      const g = t - glanceAt;
      glance = glanceDir * (g < 350 ? EASE.s(g / 350) : g < 1700 ? 1 : g < 2100 ? 1 - EASE.s((g - 1700) / 400) : 0);
      if (g >= 2100 || act) { glanceAt = -1; nextGlance = t + 5000 + Math.random() * 5000; glance = act ? 0 : glance; }
    }
    const I = idle(t, idleW, glance);

    // the springs, pushed by how the head accelerates (up is negative)
    const ay = accel(headY, act, ta), ax = accel(headX, act, ta);
    const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
    for (let i = 0; i < n; i++) {
      stepSpring(S.leafL, -ay * 1.6 + ax * .8, h); stepSpring(S.leafR, -ay * 1.6 - ax * .8, h);
      stepSpring(S.armL, ay * .8 - ax * .5, h); stepSpring(S.armR, ay * .8 + ax * .5, h);
      stepSpring(S.skirt, -ay * .006, h); stepSpring(S.head, -ay * .25, h); stepSpring(S.stem, -ax * 1.5, h);
    }

    const armL = extra.arms + extra.armL + I.arms + S.armL.x, armR = extra.arms + extra.armR + I.arms + S.armR.x;
    const leafL = extra.leaves + extra.leafL + I.leaves + I.leafL + S.leafL.x, leafR = extra.leaves + extra.leafR + I.leaves + S.leafR.x;
    const P = p;
    write("root", P.root.x, P.root.y, P.root.r, P.root.sx, P.root.sy);
    write("spin", P.spin.x, P.spin.y, P.spin.r, P.spin.sx, P.spin.sy);
    write("torso", P.torso.x, P.torso.y, P.torso.r, P.torso.sx * I.torsoSx, P.torso.sy * I.torsoSy);
    write("foot-l", P["foot-l"].x, P["foot-l"].y, P["foot-l"].r, 1, 1);
    write("foot-r", P["foot-r"].x, P["foot-r"].y, P["foot-r"].r, 1, 1);
    write("arm-l", P["arm-l"].x, P["arm-l"].y, armL, 1, 1);
    write("arm-r", P["arm-r"].x, P["arm-r"].y, -armR, 1, 1);
    const sk = S.skirt.x;
    write("skirt", 0, 0, P.skirt.r, P.skirt.sx * (1 - sk * .3), P.skirt.sy * (1 + sk));
    write("head", P.head.x, P.head.y + I.headY + S.head.x, P.head.r + I.headR, P.head.sx, P.head.sy);
    write("face", P.face.x + I.faceX, P.face.y, P.face.r, P.face.sx, P.face.sy);
    write("eye-l", P["eye-l"].x, P["eye-l"].y, P["eye-l"].r, P["eye-l"].sx, P["eye-l"].sy);
    write("eye-r", P["eye-r"].x, P["eye-r"].y, P["eye-r"].r, P["eye-r"].sx, P["eye-r"].sy);
    write("mouth", P.mouth.x, P.mouth.y, P.mouth.r, P.mouth.sx, P.mouth.sy);
    write("stem", 0, 0, P.stem.r + I.stemR + S.stem.x, 1, 1);
    write("leaf-l", 0, 0, -leafL, 1, 1);
    write("leaf-r", 0, 0, leafR, 1, 1);

    // the face: the act's, else the rest's; a blink now and then while the eyes are open
    let [eyes] = act ? step(faceTrack(act, 1), ta) : ["open"];
    const [mouth] = act ? step(faceTrack(act, 2), ta) : ["open"];
    let lid = false;
    if (eyes === "lid") { eyes = "open"; lid = true; }
    if (blinkAt < 0 && t > nextBlink && (eyes === "open" || eyes === "look") && !lid) blinkAt = t;
    if (blinkAt >= 0) {
      const b = t - blinkAt;
      if (b < 45) lid = true; else if (b < 115) eyes = "shut"; else if (b < 160) lid = true;
      else { blinkAt = -1; nextBlink = t + (Math.random() < .14 ? 220 : 2200 + Math.random() * 3300); }
      if (eyes !== "open" && eyes !== "look" && eyes !== "shut") blinkAt = -1;
    }
    face("l", eyes, lid && eyes !== "shut"); face("r", eyes, lid && eyes !== "shut"); face("m", mouth);

    fx(act, ta, t);
  }

  /* the extras: each turns on and off by a stepped track of the act, and moves by itself while on */
  function fx(a, ta, t) {
    const tr = a ? a.fx || {} : {};
    const state = (name) => (tr[name] ? step(tr[name], ta) : [0, 0]);
    // the sparkles: each stroke pops out from its inner end, one after another, then they pulse; they shrink away when off
    const [sp, spSince] = state("spark");
    ["l", "r"].forEach((side, si) => {
      const ts = ta - spSince - si * 70;
      write("spark-" + side, 0, 0, -16.51 + (sp ? Math.sin(PI2 * ts / 900) * 5 : 0), 1, 1);
      ["s1", "s2", "s3"].forEach((s, i) => {
        const tt = ts - i * 55;
        let sc, o;
        if (sp) { sc = tt < 0 ? 0 : tt < 260 ? EASE.bk(tt / 260) : 1 + .1 * Math.max(0, Math.sin(PI2 * (tt - 260) / 520)); o = tt < 0 ? 0 : Math.min(1, tt / 90); }
        else { const e = spSince ? Math.min(1, Math.max(0, (ta - spSince - i * 40) / 220)) : 1; sc = 1 - .6 * e; o = 1 - e; }
        write(`${s}-${side}`, 0, 0, 0, sc, sc, o);
      });
    });
    // the thought bubble: the small dot, the bigger one, then the cloud; it bobs; off, it goes the other way round
    const [bu, buSince] = state("bubble");
    ["bubble-dot2", "bubble-dot1", "bubble-cloud"].forEach((name, i) => {
      let sc, o, y = 0;
      if (bu) {
        const tt = ta - buSince - i * 160;
        sc = tt < 0 ? 0 : tt < 320 ? EASE.bk(tt / 320) : 1 + (i === 2 ? .025 * Math.sin(PI2 * (tt - 320) / 1700) : 0);
        o = tt < 0 ? 0 : Math.min(1, tt / 110);
        y = tt > 0 ? -1.6 * Math.sin(PI2 * (tt - i * 140) / 2000) : 0;
      } else {
        const e = buSince ? Math.min(1, Math.max(0, (ta - buSince - (2 - i) * 110) / 240)) : 1;
        sc = 1 - .35 * e; o = 1 - e; y = -4 * e;
      }
      write(name, 0, y, 0, sc, sc, o);
    });
    // the Zzz: the small z, the middle one, then the big one come up in turn, float, and fade upwards; again, while asleep
    const [zz, zzSince] = state("zzz");
    ["zzz-z1", "zzz-z2", "zzz-z3"].forEach((name, i) => {
      let sc = 1, o = 0, x = 0, y = 0, r = 0;
      if (zz) {
        const c = (ta - zzSince) % 2700, tt = c - i * 330;
        if (tt >= 0) {
          sc = tt < 360 ? .4 + .6 * EASE.bk(tt / 360) : 1;
          o = tt < 200 ? tt / 200 : c > 2100 ? Math.max(0, 1 - (c - 2100) / 450) : 1;
          y = 8 * (1 - EASE.o(Math.min(1, tt / 600))) - (c > 2100 ? 9 * EASE.s(Math.min(1, (c - 2100) / 500)) : 0);
          x = -3 * (1 - EASE.o(Math.min(1, tt / 600)));
          r = 5 * Math.sin(PI2 * (tt + i * 200) / 1500);
          y += 1.4 * Math.sin(PI2 * (tt + i * 300) / 1300);
        }
        zLast[i] = o;
      } else if (zzSince) {
        const e = Math.min(1, Math.max(0, (ta - zzSince) / 400));
        o = zLast[i] * (1 - e); y = -6 * e;
      }
      write(name, x, y, r, sc, sc, o);
    });
  }

  /* a mood held still (reduced motion, or asked for): its pose, its face and its extras, no springs, no life */
  function still(name) {
    const s = STILL[name] || STILL.idle;
    const a = { ms: 1, tracks: s.tracks || {}, face: [[0, s.eyes, s.mouth]], fx: s.fx || {} };
    const { p, extra } = keyed(a, 0);
    for (const b of BONES) {
      const q = p[b];
      if (b === "arm-l") write(b, q.x, q.y, extra.arms + extra.armL, 1, 1);
      else if (b === "arm-r") write(b, q.x, q.y, -(extra.arms + extra.armR), 1, 1);
      else if (b === "leaf-l") write(b, 0, 0, -(extra.leaves + extra.leafL), 1, 1);
      else if (b === "leaf-r") write(b, 0, 0, extra.leaves + extra.leafR, 1, 1);
      else write(b, q.x, q.y, q.r, q.sx, q.sy);
    }
    face("l", s.eyes, false); face("r", s.eyes, false); face("m", s.mouth);
    // the extras at rest, as Figma draws them
    const on = (n) => (a.fx[n] ? a.fx[n][0][1] : 0);
    ["l", "r"].forEach((side) => { write("spark-" + side, 0, 0, -16.51, 1, 1); ["s1", "s2", "s3"].forEach((x) => write(`${x}-${side}`, 0, 0, 0, 1, 1, on("spark"))); });
    ["bubble-dot2", "bubble-dot1", "bubble-cloud"].forEach((x) => write(x, 0, 0, 0, 1, 1, on("bubble")));
    ["zzz-z1", "zzz-z2", "zzz-z3"].forEach((x) => write(x, 0, 0, 0, 1, 1, on("zzz")));
  }

  const rig = {
    /** play an act from its start (null: back to idling); done is called when it has played */
    play(name, done) {
      const a = name ? ACTS[name] : null;
      if (reducedMotion() || held) {
        // still: the mood for as long as the act lasts, then the rest
        clearTimeout(heldUntil);
        still(name || "idle");
        if (name) heldUntil = setTimeout(() => { still(held || "idle"); if (done) done(); }, a ? a.ms : 0);
        return;
      }
      act = a; actT0 = performance.now() - t0; onDone = done || null;
    },
    hold(name) { held = name; cancelAnimationFrame(raf); still(name || "idle"); },
    stop() { alive = false; cancelAnimationFrame(raf); clearTimeout(heldUntil); ro.disconnect(); },
  };
  if (reducedMotion()) still("idle"); else raf = requestAnimationFrame(frame);
  return rig;
}

/** Sprout, drawn as wide as its box (163.6 units times --k): act plays once per run, then it idles; still holds a mood */
export function Sprout({ act = null, run = 0, onDone, still = null, label = "Sprout" }) {
  const el = useRef(null), rig = useRef(null), tree = useRef(null), done = useRef(onDone);
  done.current = onDone;
  if (!tree.current) tree.current = markup();
  useLayoutEffect(() => {
    rig.current = createRig(el.current);
    if (still) rig.current.hold(still);
    return () => rig.current.stop();
  }, []);
  useEffect(() => { if (still && rig.current) rig.current.hold(still); }, [still]);
  useEffect(() => {
    if (!rig.current || still) return;
    rig.current.play(act, () => done.current && done.current(act));
  }, [act, run]);
  return html`<div class="sp" ref=${el} role="img" aria-label=${label}>${tree.current}</div>`;
}
