/* The popups drawn from a whole Figma screen (the Lucky Draw's and the Bonuses'): the dim over everything and, on it, the screen's own
   1080 x 2400, so each part sits where its frame has it. On a phone shorter than the frame it is drawn smaller, whole.

     <${PopupStage} value=${popup && { kind: popup }} label="Buy tickets" pad=${60} onClose=${…}>${(v, on) => html`…`}<//>

   value: what is up, or nothing (it fades out showing what it last had: useShown); pad: how much of the frame's top and foot is empty, so a
   short phone may cut it; tone: a class on the dim (the streak's blue); sheet: the content is a sheet at the screen's foot, not the frame;
   onClose: a tap beside what is on it, or Escape. The layer it is in: .tpx .tp .xpx (main.js). Styles: app/lucky-draw.css. */
import { html, useState, useEffect, useRef, useLayoutEffect } from "../../vendor/htm-preact.js";

/** shown while it is wanted, and a moment after, so it fades out; v is what it showed last; on: in place (after its first frame) */
export function useShown(value, ms = 320) {
  const last = useRef(value), open = !!value;
  if (open) last.current = value;
  const [mounted, setMounted] = useState(open), [on, setOn] = useState(false);
  useEffect(() => {
    if (open) { setMounted(true); const r = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true))); return () => cancelAnimationFrame(r); }
    setOn(false);
    const t = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(t);
  }, [open]);
  return { v: last.current, show: open || mounted, on: on && open };
}

export function PopupStage({ value, label, pad = 0, tone = "", sheet = false, onClose, children }) {
  const { v, show, on } = useShown(value), host = useRef(null), [k, setK] = useState(1);
  const draw = [].concat(children)[0], close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const f = () => {
      const r = host.current && host.current.getBoundingClientRect();
      if (r && r.width) setK(Math.min(1, r.height / (Math.min(r.width, 560) / 1080) / (2400 - 2 * pad)));
    };
    f(); addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, [show, pad]);
  // the dialog takes the focus when it opens, without a ring on a button nobody chose
  useEffect(() => { if (on && host.current && document.hasFocus()) host.current.focus({ preventScroll: true }); }, [on]);
  useEffect(() => {
    if (!on) return;
    const esc = (e) => { if (e.key === "Escape") close.current(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [on]);
  if (!show) return null;
  const beside = (e) => { if (on && (e.target === host.current || e.target.classList.contains("xp-body"))) onClose(); };
  return html`<div class=${"tp-pop xp-pop" + (on ? " on" : "") + (tone ? " " + tone : "")} ref=${host} tabindex="-1" role="dialog" aria-modal="true" aria-label=${label} onClick=${beside}>
    ${sheet ? draw(v, on) : html`<div class="xp-body" style=${`--k:${k}`}>${draw(v, on)}</div>`}
  </div>`;
}
