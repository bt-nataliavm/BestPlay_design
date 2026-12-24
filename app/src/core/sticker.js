/* The Sticker look: our Home, four of its popups and one event (the Treasure Trove), drawn in another style (screens/sticker-ui.js), as a
   small state machine of its own. It is a look to try, beside today's app: nothing here touches the player's real balances, tasks or event
   (core/trove.js), so it can be played through and started again. The amounts are the app's own samples.

     popup    null, "day" (the streak's gift), "tasks", "alerts", "cash" or "in" (You're in!, on the event)
     day      today's gift is claimed       opened: the gift is open, its coins showing
     tasks    each task done or not         playing: the task being played       paid: their coins are collected
     alerts   notifications are on          sending: the cash out, null, "going" or "sent"
     ev       the event: gems, boxes opened, opening (a box), playing (a game), gain (gems on their way to the bar), in (qualified)
     busy     coins or gems are in the air: nothing to tap
     met      the Home's arrival run (useRun in the screens): how many of its tiles the coin has been to, 0 to RUN. Until it has been, a tile
              shows what it had before (was); at RUN everything shows what it is
     double   Double Your Coins: the coins earned towards TARGET
     say      what the Home's board says for a moment, { small, big }; null: the event's time */
import { createStore } from "./store.js";
import { fmt } from "./format.js";
import { GOAL, PRIZE, BOXES, BOX_GAIN, GAIN } from "./trove.js";

export { GOAL, PRIZE, BOXES };
export const TASKS = [
  { game: "domino", title: "Win 10/10 levels", where: "in Domino", pay: 30000 },
  { game: "blocks", title: "Win 10/10 levels", where: "in Block Blitz", pay: 50000 },
  { game: "tubes", title: "Win 1 game", where: "in Water Sort", pay: 30000 },
  { game: "dots", title: "Use 1 bonus roll", where: "in Domino", pay: 30000 },
  { game: "dice", title: "Win 5/10 levels", where: "in Yatzy", pay: 30000 },
];
export const ALL_PAY = TASKS.reduce((s, t) => s + t.pay, 0);
export const GIFT = 25000, ALERT_PAY = .5, TARGET = 400000, PLAY_PAY = 5000;
/** the arrival run: its tiles, and what the game it starts from paid */
export const RUN = 6, RUN_PAY = 50000, RUN_CASH = .5;
/** the games that give emeralds on the event's page, by their speed (core/trove.js) */
export const GAMES = [
  { id: "domino", name: "Domino Legends", speed: "hyper", words: "Hyper Earning Speed", gems: 3 },
  { id: "dice", name: "Yatzy", speed: "fast", words: "Fast Earning Speed", gems: 2 },
  { id: "blocks", name: "Block Blitz", speed: "slow", words: "Slow Earning Speed", gems: 1 },
];
const OTHERS = 14400000;
const TASK_MS = 1100, BOX_MS = 750, GAME_MS = 1300, SEND_MS = 1500;

/** where it can start from: the debug menu's Sticker look, and the website's list */
export const PLACES = [["home", "The Home"], ["day", "Daily gift"], ["tasks", "Bonus tasks"], ["alerts", "Turn on alerts"], ["cash", "Cash out"], ["event", "The event"], ["in", "The event · you’re in"]];

const store = createStore();
let S = fresh("home"), timers = [];
const set = (s) => { S = { ...S, ...s }; store.emit(); };
const ev = (e) => set({ ev: { ...S.ev, ...e } });
const later = (ms, f) => timers.push(setTimeout(f, ms));

function fresh(place, run = 0) {
  return { run, place, coins: 5900378, cash: 2.81, popup: ["day", "tasks", "alerts", "cash", "in"].includes(place) ? place : null, day: false, opened: false, tasks: [true, true, true, false, false],
    playing: null, paid: false, alerts: false, sending: null, busy: false, met: place === "home" ? 0 : RUN, double: 205000, say: null,
    ev: { gems: place === "in" ? GOAL : 0, boxes: place === "in" ? BOXES : 0, opening: false, playing: null, gain: 0, in: false } };
}

export const sticker = {
  subscribe: store.subscribe,
  get version() { return store.version; },
  get state() { return S; },
  /** start again from a place (PLACES); the screen goes there (screens/sticker-ui.js) */
  start(place = "home") { timers.forEach(clearTimeout); timers = []; S = fresh(place, S.run + 1); store.emit(); },
  open(popup) { if (!S.busy) set({ popup, opened: false, sending: null }); },
  close() { if (S.sending !== "going" && S.playing == null) set({ popup: null }); },
  busy(b) { set({ busy: b }); },
  meet(met) { if (met > S.met) set({ met }); },
  /** the board says it, then goes back to the event's time */
  tell(small, big, ms = 2400) { const say = { small, big }; set({ say }); later(ms, () => { if (S.say === say) set({ say: null }); }); },
  /** what was won has landed on its balance: the board says it, and coins count towards Double Your Coins */
  land({ coins = 0, cash = 0, what }) {
    const double = Math.min(TARGET, S.double + coins), full = double === TARGET && S.double < TARGET;
    set({ coins: S.coins + coins, double, cash: Math.round((S.cash + cash) * 100) / 100 });
    if (coins) sticker.tell(what || "GAME COINS", "+" + (coins < 1e5 ? fmt.coins(coins) : fmt.short(coins)));
    if (cash) sticker.tell(what || "CASH REWARD", "+" + fmt.cash(cash));
    if (full) later(1900, () => sticker.tell("TARGET REACHED", "DOUBLED", 3600));
  },

  openGift() { set({ opened: true }); },
  claimDay() { set({ day: true, popup: null }); },
  playTask(i) {
    if (S.playing != null || S.tasks[i]) return;
    set({ playing: i });
    later(TASK_MS, () => set({ playing: null, tasks: S.tasks.map((t, k) => t || k === i) }));
  },
  collectTasks() { set({ paid: true, popup: null }); },
  turnOn() { set({ alerts: true }); },
  send() { set({ sending: "going" }); later(SEND_MS, () => set({ sending: "sent", cash: 0 })); },

  openBox() { if (S.ev.opening || S.busy || S.ev.boxes >= BOXES) return; ev({ opening: true }); later(BOX_MS, () => ev({ opening: false, boxes: S.ev.boxes + 1, gain: BOX_GAIN })); },
  playGame(id) { if (S.ev.playing || S.busy) return; ev({ playing: id }); later(GAME_MS, () => ev({ playing: null, gain: GAIN[GAMES.find((g) => g.id === id).speed] })); },
  /** the gems on their way are on the bar; at 2000 the player is in */
  gather() {
    const gems = S.ev.gems + S.ev.gain, now = gems >= GOAL && !S.ev.in && S.popup !== "in";
    ev({ gems, gain: 0 });
    if (now) later(700, () => set({ popup: "in" }));
  },
  goIn() { set({ popup: null, ev: { ...S.ev, in: true } }); },
  /** the player's share of the prize, in dollars */
  share: (gems) => PRIZE * gems / (OTHERS + gems),
};
