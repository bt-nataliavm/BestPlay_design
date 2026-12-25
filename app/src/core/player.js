/* Who is playing: the scenario the app was started as. The real screens read it to decide what to show: the tutorials and the onboarding for
   a first-time player, none of them for a player of a week. It is kept across launches (a phone with no storage just forgets it).

     player.scenario              "first", "week", or null before one was chosen
     player.info                  { name, line, days, onboarding } of the chosen one
     player.set("week")           only the choice (become() is what switches player)
     become("first", from)        be that player, with what that player has: every way of switching player goes through it
     startAs(nav, "first")        become that player and go where that player begins: the Home

   Where a scenario begins is the one place to change as the real screens arrive: a first-time player begins on the Home with the
   onboarding paying real cash (core/onboarding.js: the tour of the Home's head, the coach marks, the card of tasks) and the bar to the
   first cash out (core/first-cash.js), a player of a week on the Home with none of it, and with the referral program (core/referral.js:
   the invite banner on the Home and its pages) and the cash-out's own wallet (core/cashout.js). */
import { onboarding } from "./onboarding.js";
import { referral } from "./referral.js";
import { cashout } from "./cashout.js";
import { firstCash } from "./first-cash.js";
import { coins } from "./coins.js";
import { luckyDraw } from "./lucky-draw.js";
import { bonuses } from "./bonuses.js";
import { createStore } from "./store.js";

const KEY = "bestplay.player";

export const SCENARIOS = {
  // the product brief "Min cashout progress bar": the onboarding in cash, and a bar on the Home to the first cash out (core/first-cash.js)
  first: { name: "First-time player", line: "Tutorials and onboarding, first cash out bar", about: "Starts with the tour of the Home, the coach marks and rewards in real cash, with a bar to the first $10 cash out.", days: 0, onboarding: true },
  week: { name: "Player for a week", line: "No tutorials, no onboarding", about: "Straight into the app, as someone who has been playing for a week.", days: 7, onboarding: false },
};

let scenario = null;
try { const s = localStorage.getItem(KEY); if (SCENARIOS[s]) scenario = s; } catch (e) {}
const store = createStore();

export const player = {
  get scenario() { return scenario; },
  get info() { return scenario ? SCENARIOS[scenario] : null; },
  set(id) {
    if (!SCENARIOS[id]) return;
    scenario = id;
    try { localStorage.setItem(KEY, id); } catch (e) {}
    store.emit();
  },
  subscribe: store.subscribe,
  get version() { return store.version; },
};

/** Be this player, from the start. A first-time player has the onboarding paying cash and the first cash out's bar (from its point on
    the bar `from`, FLOW.cash.scenarios, or its start), and no referral program; a player of a week has the referral program (from `from`,
    or the invitation) and the cash-out's "earned" wallet, and no onboarding. */
export function become(id, from) {
  if (!SCENARIOS[id]) return;
  coins.reset(); luckyDraw.reset(); bonuses.reset();
  player.set(id);
  if (id === "first") { referral.stop(); firstCash.start(from || "start"); }
  else { firstCash.stop(); onboarding.stop(); cashout.start("earned"); referral.start(from || "invite"); }
}

export function startAs(nav, id, from) {
  become(id, from);
  nav.home();
}
