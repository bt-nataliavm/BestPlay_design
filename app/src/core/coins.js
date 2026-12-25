/* The player's game coins as every screen shows them: the player's own (the onboarding's for a first-time player, the Referral's for a
   player of a week, or else the Home's number), plus what the Cash Roulette has paid (core/roulette.js), plus what the Lucky Draw, the
   missions of Shortcut to big money! and the streak have added or taken (extra, here).

     coins.total          what the player has now
     coins.add(1000)      a reward           coins.spend(500000)   a purchase: false, and nothing taken, when there are not enough
     coins.reset()        a new player (core/player.js) */
import { onboarding } from "./onboarding.js";
import { referral } from "./referral.js";
import { roulette } from "./roulette.js";
import { createStore } from "./store.js";

const HOME = 5900378;   // the Home's own number (Figma), with no flow running
const store = createStore();
let extra = 0;

export const coins = {
  subscribe: store.subscribe,
  get version() { return store.version; },
  get extra() { return extra; },
  get total() {
    const ob = onboarding.state, rf = referral.state, own = ob ? ob.coins : rf ? rf.coins : null;
    return (own == null ? HOME : own) + roulette.state.coins + extra;
  },
  add(n) { extra += n; store.emit(); },
  spend(n) { if (n > coins.total) return false; extra -= n; store.emit(); return true; },
  reset() { extra = 0; store.emit(); },
};
