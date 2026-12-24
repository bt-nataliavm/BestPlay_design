/* Sprout, the buddy (Figma: "Buddy 01 · Sprout"): which of its five animations is playing. A tap on Sprout plays the next one, the
   debug menu plays any of them (screens/buddy.js); the animations themselves are in ui/sprout-acts.js, the puppet in ui/sprout.js.

     act   the animation playing, or null while Sprout idles (breathes, blinks, looks around)
     run   counts the plays, so the same animation asked for twice plays twice
     last  the one played last: a tap plays the one after it, in ORDER */
import { createStore } from "./store.js";

/** the five animations, in the order a tap plays them, with the names the Figma frame's States give them */
export const MOODS = [["happy", "Happy"], ["veryhappy", "Very Happy"], ["hungry", "Hungry"], ["sad", "Sad"], ["sleep", "Sleep"]];
export const ORDER = MOODS.map(([id]) => id);

const store = createStore();
let state = { act: null, run: 0, last: null };
const set = (s) => { state = { ...state, ...s }; store.emit(); };

export const buddy = {
  subscribe: store.subscribe,
  get version() { return store.version; },
  get state() { return state; },
  /** play one animation from its start */
  play(act) { set({ act, run: state.run + 1, last: act }); },
  /** play the one after the last, from Happy */
  next() { buddy.play(ORDER[(ORDER.indexOf(state.last) + 1) % ORDER.length]); },
  /** the animation has played: Sprout idles again (an act that was replaced in the meantime is not this one) */
  done(act) { if (state.act === act) set({ act: null }); },
  reset() { set({ act: null, last: null }); },
};
