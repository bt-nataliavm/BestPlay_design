/* The Home's bonuses (Figma page "Home - Bonuses"), each opened by its own button; their popups are screens/bonuses.js:

     2X Coins (Double Your Coins on the Home)   Start now! plays a rewarded video, then every coin the player earns from the missions counts
                                                 double for 24 hours: start, active (just started, nothing earned yet), earned (so far)
     the Bonus streak (the streak under it)      a rewarded video, then what the day pays, once a day: coins, or cash on days 3 and 7. Claimed,
                                                 the flame is on the day; a tap on the streak goes on to the next day, and after day 7 a new
                                                 week starts
     Shortcut to big money!                      the card's missions: Go! plays the game, Claim! opens Congrats, where Get double plays a
                                                 rewarded video for twice the coins
     Rate us (the Profile)                       one to three stars go to Besty, four or five to the store's page

   popup is which is up; wait the line over it while a video or a game plays. */
import { cashout } from "./cashout.js";
import { coins } from "./coins.js";
import { FLOW } from "./onboarding-flow.js";
import { createStore } from "./store.js";

export const DAY = 24 * 3600 * 1000, WAIT_MS = 1900;
/** the streak's days: what each pays (days 3 and 7 cash, as the bills on the Home's streak say), and the longest streak so far */
export const STREAK = { longest: 7, pays: [{ coins: 10 }, { coins: 10 }, { cash: 0.1 }, { coins: 10 }, { coins: 10 }, { coins: 10 }, { cash: 0.5 }] };
/** the missions: what each pays, what it asks, the game it plays */
export const MISSIONS = [
  { pay: 500, text: "Collect the welcome bonus", game: "Kitchen Ninja" },
  { pay: 1000, text: "Win 1 regular level", game: "Kitchen Ninja" },
  { pay: 1500, text: "Play 10 levels in Kitchen Ninja", game: "Kitchen Ninja" },
];

const store = createStore(), emit = store.emit;
const fresh = () => ({ popup: null, wait: null, until: 0, earned: 0, days: 1, streak: false, open: false, missions: ["claimed", "claim", "go"], mission: 1, stars: 0 });
let S = fresh();

const running = () => S.until > Date.now();
/** something plays (a video, a game), then f; a new player meanwhile stops it */
function wait(line, f) {
  if (S.wait) return;
  const s = S;
  s.wait = line;
  emit();
  setTimeout(() => { if (S === s) { s.wait = null; f(); emit(); } }, WAIT_MS);
}

export const bonuses = {
  get state() { return S; },
  subscribe: store.subscribe,
  get version() { return store.version; },
  get running() { return running(); },
  reset() { S = fresh(); emit(); },
  close() { if (S.popup && !S.wait) { S.popup = null; emit(); } },

  /* 2X Coins */
  openDouble() { S.popup = !running() ? "start" : S.earned ? "earned" : "active"; emit(); },
  startDouble() { if (S.popup === "start") wait(FLOW.video.title, () => { S.until = Date.now() + DAY; S.earned = 0; S.popup = "active"; }); },
  /** the debug dashboard: 2X running for a while, with this much earned (before it is doubled) */
  jumpDouble(earned) { S.until = Date.now() + (earned ? 21 * 3600 + 14 * 60 + 8 : 24 * 3600) * 1000; S.earned = earned; S.popup = earned ? "earned" : "active"; emit(); },
  stopDouble() { S.until = 0; S.earned = 0; S.popup = "start"; emit(); },

  /* the streak: days are claimed, and streak says today's is one of them */
  openStreak() { if (S.streak) bonuses.nextDay(); else { S.popup = "streak"; emit(); } },
  /** the day to claim, 1 to 7, and what it pays */
  get today() { const day = Math.min(S.days + 1, STREAK.pays.length); return { day, pay: STREAK.pays[day - 1] }; },
  /** the video, then done(pay): the popup is still up, so the coins or the bills fly from its pill */
  claimStreak(done) {
    if (S.popup !== "streak") return;
    wait(FLOW.video.title, () => {
      const { pay } = bonuses.today;
      S.days++; S.streak = true;
      if (pay.cash) cashout.credit(pay.cash); else coins.add(pay.coins);
      done(pay);
      S.popup = null;
    });
  },
  /** a day passes: the next one can be claimed; after the seventh, day 1 of a new week */
  nextDay() { if (S.streak) wait("The next day…", () => { S.streak = false; if (S.days === STREAK.pays.length) S.days = 0; }); },
  /** the debug dashboard: this day to claim, or (claimed) all seven done */
  jumpStreak(day, claimed = false) { S.days = claimed ? day : day - 1; S.streak = claimed; S.popup = null; emit(); },

  /* the missions */
  toggle(on = !S.open) { S.open = on; emit(); },
  /** what mission i pays now: twice while 2X runs */
  payOf(i) { return MISSIONS[i].pay * (running() ? 2 : 1); },
  play(i) { if (S.missions[i] === "go") wait(`Playing ${MISSIONS[i].game}…`, () => { S.missions[i] = "claim"; }); },
  openMission(i) { if (S.missions[i] === "claim") { S.mission = i; S.popup = "mission"; emit(); } },
  /** the coins, once or (a video first) twice; done() as the streak's */
  claimMission(double, done) {
    if (S.popup !== "mission") return;
    const i = S.mission, pay = () => {
      if (S.missions[i] !== "claim") return;
      const n = bonuses.payOf(i) * (double ? 2 : 1);
      if (running()) S.earned += n / 2;
      S.missions[i] = "claimed";
      coins.add(n);
      done();
      S.popup = null;
    };
    if (double) wait(FLOW.video.title, pay); else if (!S.wait) { pay(); emit(); }
  },
  /** the debug dashboard: this many missions claimed, the next one done, the card open */
  jumpMissions(n) { S.missions = MISSIONS.map((_, i) => (i < n ? "claimed" : i === n ? "claim" : "go")); S.open = true; S.popup = null; emit(); },

  /* Rate us */
  openRate() { S.stars = 0; S.popup = "rate"; emit(); },
  /** the stars show a moment, then: few go to Besty (toBesty), many to the thanks */
  rate(n, toBesty) {
    if (S.popup !== "rate" || S.stars) return;
    const s = S;
    s.stars = n;
    emit();
    setTimeout(() => { if (S !== s || s.popup !== "rate") return; s.popup = n > 3 ? "thanks" : null; emit(); if (n <= 3) toBesty(); }, 650);
  },
};
