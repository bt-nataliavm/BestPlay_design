/* The player's game coins as every screen shows them: the player's own (the onboarding's for a first-time player, the Referral's for a
   player of a week, or else the Home's number), plus what the Cash Roulette has paid (core/roulette.js). What the Lucky Draw, the
   missions of Shortcut to big money! and the streak add or take goes into the player's own, so it converts to cash with the rest.

     coins.total          what the player has now
     coins.add(1000)      a reward           coins.spend(500000)   a purchase: false, and nothing taken, when there are not enough
     coins.convert()      all of them turn into cash (core/first-cash.js): they go to 0, and how many there were is said
     coins.reset()        a new player (core/player.js) */
import { onboarding } from "./onboarding.js";
import { referral } from "./referral.js";
import { roulette } from "./roulette.js";
import { createStore } from "./store.js";

const HOME = 5900378;   // the Home's number (Figma)
const store = createStore();
const home = { coins: HOME }; // the Home's own number, with no flow running
let taken = 0;               // of what the Cash Roulette has paid, what is spent or converted
const own = () => onboarding.state || referral.state || home;
const won = () => { const c = roulette.state.coins; if (c < taken) taken = 0; return c - taken; };   // the wheel started again: nothing taken yet

export const coins = {
  subscribe: store.subscribe,
  get version() { return store.version; },
  get total() { return own().coins + won(); },
  add(n) { own().coins += n; store.emit(); },
  // the player's own go first, then the Cash Roulette's
  spend(n) {
    if (n > coins.total) return false;
    const o = own(), mine = Math.min(n, o.coins);
    o.coins -= mine; taken += n - mine; store.emit(); return true;
  },
  convert() { const n = coins.total; if (n > 0) { onboarding.convertCoins(); taken = roulette.state.coins; store.emit(); } return n; },
  reset() { home.coins = HOME; taken = 0; store.emit(); },
};
