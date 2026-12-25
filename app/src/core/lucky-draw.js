/* The Lucky Draw, July's event (Figma page "Home - Lucky Draw"): coins buy tickets, tickets go into the draw, and the draw's winners get a
   prize. The page is screens/lucky-draw.js; its popups go one after another:

     buy         Buy tickets: a pack is picked (5 tickets, or the largest the player's coins buy), "Buy for 500k" takes the coins
     purchased   You purchased!: +5 tickets; Collect adds them to the player's own (the page's and the Events July card's x2)
     won         You won a prize! (the debug dashboard's: the draw itself is weeks away): the gift, Show me!
     prize       You won $100!, or the iPhone: Open email, or Later */
import { coins } from "./coins.js";
import { createStore } from "./store.js";

/** the packs: how many tickets, what they cost and how the row says it */
export const PACKS = [
  { n: 1, cost: 200000, price: "200k" },
  { n: 5, cost: 500000, price: "500k" },
  { n: 20, cost: 1000000, price: "1M" },
  { n: 100, cost: 5000000, price: "5M" },
];
export const packOf = (n) => PACKS.find((p) => p.n === n) || PACKS[0];
export const ticketsOf = (n) => `${n} ticket${n === 1 ? "" : "s"}`;

/** the prizes: the name on the card, what You won says, and how many there are when they are few */
export const PRIZES = {
  iPhone: { name: "iPhone 17 Pro", won: "You won an iPhone!", count: "x1" },
  Cash: { name: "+$100", won: "You won $100!" },
  MacBook: { name: "MacBook Air", won: "You won a MacBook!", count: "x1" },
};

const store = createStore(), emit = store.emit;
const fresh = () => ({ tickets: 2, spent: 0, popup: null, pick: 5, prize: "Cash" });
let S = fresh();

export const luckyDraw = {
  get state() { return S; },
  subscribe: store.subscribe,
  get version() { return store.version; },
  reset() { S = fresh(); emit(); },
  /** the debug menu: as it was, the coins spent on tickets given back */
  again() { const n = S.spent; luckyDraw.reset(); if (n) coins.add(n); },

  /** Buy tickets: 5 picked, or the largest pack the coins buy when they do not buy 5 */
  buy() {
    const can = PACKS.filter((p) => p.cost <= coins.total && p.n <= 5);
    S.pick = can.length ? can[can.length - 1].n : null;   // none: the button sends them to earn coins
    S.popup = "buy";
    emit();
  },
  pick(n) { if (packOf(n).cost <= coins.total) { S.pick = n; emit(); } },
  /** the coins go, the tickets are on their way */
  pay() {
    if (S.popup !== "buy" || !S.pick || !coins.spend(packOf(S.pick).cost)) return;
    S.spent += packOf(S.pick).cost;
    S.popup = "purchased";
    emit();
  },
  collect() { if (S.popup === "purchased") { S.tickets += S.pick; S.popup = null; emit(); } },
  /** the draw picks the player (the debug dashboard) */
  win(prize) { S.prize = prize; S.popup = "won"; emit(); },
  show() { if (S.popup === "won") { S.popup = "prize"; emit(); } },
  /** put the popup away: bought tickets are the player's either way */
  close() { if (S.popup === "purchased") luckyDraw.collect(); else if (S.popup) { S.popup = null; emit(); } },
};
