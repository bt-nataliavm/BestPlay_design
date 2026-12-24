/* Sprout, the buddy (Figma "Buddy 01 · Sprout", 32799:17874), in a popup over the Home (#/buddy): Sprout alone, standing in the dimmed
   Home, idling until it is asked for one of its five animations (ui/sprout-acts.js): Happy, Very Happy, Hungry, Sad and Sleep. A tap on
   Sprout plays the next one, in that order; the debug menu's Sprout group plays any of them, from the Home too. A tap beside Sprout, or
   Escape, closes it. Which one is playing is core/buddy.js. The animations start once the popup has faded in, so none is missed. */
import { html, useRef, useEffect } from "../../vendor/htm-preact.js";
import { press, useEntered } from "../ui/kit.js";
import { Sprout } from "../ui/sprout.js";
import { useStore } from "../core/store.js";
import { buddy, MOODS, ORDER } from "../core/buddy.js";
import { debug } from "../core/debug.js";

export function Buddy({ nav }) {
  useStore(buddy);
  const s = buddy.state;
  const root = useRef(null), host = useRef(null);
  const ready = useEntered(root);
  const close = () => nav && nav.back();
  useEffect(() => {
    if (host.current && document.hasFocus()) host.current.focus({ preventScroll: true });
    const esc = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", esc);
    // closed halfway through an animation: it is over (opened again, Sprout idles)
    return () => { document.removeEventListener("keydown", esc); buddy.done(buddy.state.act); };
  }, []);
  const beside = (e) => { if (e.target === host.current || e.target === root.current) close(); };
  const tap = () => { if (!buddy.state.act) buddy.next(); };
  return html`<div class="bd-pop" ref=${host} tabindex="-1" role="dialog" aria-modal="true" aria-label="Sprout" onClick=${beside}>
    <section class="screen bd" ref=${root}>
      <button class="bd-sprout" aria-label="Sprout: play the next animation" onClick=${press(tap)}>
        <${Sprout} act=${ready ? s.act : null} run=${s.run} onDone=${(act) => buddy.done(act)} />
      </button>
    </section>
  </div>`;
}

/* ---------- around the screen: the debug menu and the website's Flows tab ----------
   The "Sprout" group in the debug menu (core/debug.js), on the Home and on Sprout's popup, plays each animation, opening the popup first;
   the one playing is lit. What it returns is how the website's web-app page runs it (core/embed.js): the popup opened from the Home, the
   group beside the phone, and Play tapping Sprout through the five in turn. main.js calls it once. */
const open = (nav) => { if (nav.path !== "/buddy") nav.go("/buddy"); };

// Play: tap Sprout whenever it is idle, five times (each tap plays the next animation), then stop once the last has played
function buddyStory() {
  let taps = 0;
  return () => {
    if (buddy.state.act) return null;
    if (taps >= ORDER.length) return "done";
    const b = document.querySelector(".bd-sprout");
    if (b) taps++;
    return b;
  };
}

export function buddyFeature(nav) {
  const group = () => debug.set("buddy", { title: "Sprout", scope: ["/", "/buddy"], items: MOODS.map(([id, name]) => ({
    label: name, pick: buddy.state.act === id, run: () => { open(nav); buddy.play(id); } })) });
  group();
  buddy.subscribe(group);
  const machine = {
    subscribe: buddy.subscribe,
    get version() { return buddy.version; },
    /** the popup open, Sprout idling */
    start() { buddy.reset(); open(nav); },
    /** one animation playing (an id of ORDER), or Sprout idling ("idle") */
    show(id) {
      if (id !== "idle" && !ORDER.includes(id)) return false;
      buddy.reset(); open(nav);
      if (id !== "idle") buddy.play(id);
      return true;
    },
    stateId: () => buddy.state.act || "idle",
  };
  return { id: "buddy", name: "Sprout", machine, scenario: () => "idle", setup: () => {}, story: buddyStory };
}
