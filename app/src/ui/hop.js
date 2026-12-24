/* One thing thrown from tile to tile, on a page that scrolls (the Sticker look's Home, screens/sticker-ui.js): it goes up and comes down as a
   thrown thing does, turning, and leaves a few dots behind that fade. It is drawn in a layer of the page itself, so it scrolls with the
   tiles, and takes itself away. Moved by transform and opacity alone, on the phone's compositor. (A burst of coins to a balance, over
   everything, is ui/fly.js.)

     spot(page, el, dx, dy)     where a part of the page is, in the page's own pixels: its middle, moved by dx, dy of its size
     hop(layer, { src, w, a, b })   the picture src, w pixels wide, from spot a to spot b; kept true when it lands, false when the layer was
                                cleared on the way (clear). up: how high it goes, turn: degrees, ms: how long (else by the distance), from
                                and to: its size as it sets off and lands (it comes out of, or goes into, something), dots: their colour
     clear(layer)               whatever is in the air is gone */
import { reducedMotion } from "../core/platform.js";

export function spot(page, el, dx = 0, dy = 0) {
  const p = page.getBoundingClientRect(), b = el.getBoundingClientRect();
  return { x: b.left - p.left + b.width * (.5 + dx), y: b.top - p.top + page.scrollTop + b.height * (.5 + dy) };
}

const N = 18;

export function hop(layer, { src, w, a, b, up, ms, turn = 360, from = 1, to = 1, dots }) {
  if (!layer || reducedMotion()) return Promise.resolve(!!layer);
  const far = Math.hypot(b.x - a.x, b.y - a.y), high = up ?? w * .9 + far * .16, time = ms ?? Math.min(780, 400 + far * .62);
  const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - 4 * high * t * (1 - t) });
  const el = document.createElement("span"), img = new Image();
  img.src = src; img.alt = ""; img.draggable = false;
  el.style.cssText = `position:absolute;left:${-w / 2}px;top:0;width:${w}px;will-change:transform`;
  img.style.cssText = "display:block;width:100%;height:auto;margin-top:-50%";
  el.append(img); layer.append(el);
  if (dots) for (let i = 1; i < 7; i++) {
    const p = at(i / 7), d = document.createElement("i"), s = w * (.1 + .012 * i);
    d.style.cssText = `position:absolute;left:${p.x - s / 2}px;top:${p.y - s / 2}px;width:${s}px;height:${s}px;border-radius:50%;background:${dots};opacity:0`;
    layer.prepend(d);
    d.animate([{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "none", offset: .2 }, { opacity: 0, transform: "scale(.3)" }], { duration: 620, delay: time * i / 7, easing: "ease-out" }).finished.then(() => d.remove(), () => {});
  }
  const arc = [], spin = [];
  for (let i = 0; i <= N; i++) { const t = i / N, p = at(t); arc.push({ transform: `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)` }); }
  // it swells as it leaves what it came out of, and only shrinks at the very end, going in
  for (const [t, s] of [[0, from], [.22, 1], [.86, 1], [1, to]]) spin.push({ offset: t, transform: `rotate(${(turn * t).toFixed(1)}deg) scale(${s})` });
  img.animate(spin, { duration: time, fill: "both" });
  return el.animate(arc, { duration: time, fill: "both" }).finished.then(() => { el.remove(); return true; }, () => false);
}

export function clear(layer) {
  if (!layer) return;
  layer.getAnimations({ subtree: true }).forEach((x) => x.cancel());
  layer.textContent = "";
}
