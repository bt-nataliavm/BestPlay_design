/* The Home. Home() draws the Home as the app looks today (screens/home-current.js: Figma "Home - First cash out current", "Current
   UI/Home screen"), the app's only Home, with every flow over it: the onboarding's coach and popups (screens/onboarding-ui.js), the
   first cash out's (screens/first-cash-ui.js), the cash-out sheet (screens/cashout-ui.js), the Cash Roulette and the "who is playing"
   sheet. (Our new Home, Figma "Home/Screen" and its parts, is in Figma only: it is not in the code.)

   When the app opens, a sheet over the Home asks who is playing (core/player.js): a first-time player gets the onboarding paying real
   cash (core/onboarding.js: its card on the Home, its coach marks and popups over it), with the first cash out's bar under the top card,
   Turn on alerts under the card and their popups (core/first-cash.js, screens/first-cash-ui.js), and a player of a week gets none of it,
   and gets the Referral's banner instead. Closing the sheet
   without choosing keeps whoever played last. It asks once a launch, and only when the app opened on Home (a link straight into another
   screen goes there). The same players are in the debug dashboard ("Start from", homeFeature below) for switching later. In a phone's
   browser the sheet also has an Install button under the players (ui/install-block.js), because Chrome often does not show its own
   install popup. */
import { html, useState, useRef } from "../../vendor/htm-preact.js";
import { SCENARIOS, player, startAs } from "../core/player.js";
import { embed } from "../core/embed.js";
import { fmt } from "../core/format.js";
import { press, useCount } from "../ui/kit.js";
import { InstallBlock } from "../ui/install-block.js";
import { OnboardingLayer, useOnboarding } from "./onboarding-ui.js";
import { CashoutLayer, useCashout } from "./cashout-ui.js";
import { FirstCashLayer } from "./first-cash-ui.js";
import { InviteBanner, useReferral } from "./referral-ui.js";
import { CurrentHome } from "./home-current.js";
import { RouletteLayer, useRoulette } from "./roulette-ui.js";
import { coins } from "../core/coins.js";
import { useStore } from "../core/store.js";
import { debug } from "../core/debug.js";

// the debug dashboard's "Start from": the same players as in the sheet, with the chosen one lit. main.js calls it once.
export function homeFeature(nav) {
  const group = () => debug.set("scenarios", { title: "Start from", scope: ["/"], items: Object.entries(SCENARIOS).map(([id, s]) => ({
    label: s.name, pick: player.scenario === id, run: () => startAs(nav, id) })) });
  group();
  player.subscribe(group);
}

const openedOnHome = !location.hash || location.hash === "#/" || location.hash === "#";
let asked = false;

const ICON = {
  first: html`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.8" /><path d="M6 9.5v5M18 9.5v5" /></svg>`,
  week: html`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4M9.7 14.2h4.6l-2 3.6" /></svg>`,
};

function StartSheet({ nav, state, close, dismiss }) {
  const pick = (id) => () => { close(); startAs(nav, id); };
  return html`<div class=${"sheet-wrap " + (state === "in" ? "in" : "")}>
    <div class="sheet-scrim" onClick=${dismiss}></div>
    <section class="sheet" role="dialog" aria-label="Who is playing?">
      <i class="grab"></i>
      <h2>Who is playing?</h2>
      <p class="lead">Pick who the app starts as. You can switch any time from the “i” menu.</p>
      ${Object.entries(SCENARIOS).map(([id, s]) => html`<button class=${"opt" + (player.scenario === id ? " cur" : "")} key=${id} onClick=${press(pick(id))}>
        <span class="ic">${ICON[id]}</span>
        <span class="tx"><b>${s.name}</b><span class="d">${s.about}</span></span>
        <svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>`)}
      <${InstallBlock} />
    </section>
  </div>`;
}

/** the Home screen: the app as it looks today (CurrentHome in home-current.js), every flow playing on it. ask: put up the "who is
    playing" sheet when the app opened on Home (off in the Storybook) */
export function Home({ nav, ask = true }) {
  const start = useStart(nav, ask), b = useBalances(), scroller = useRef(null);
  return html`<section class="screen home hc">
    <${CurrentHome} nav=${nav} scroller=${scroller} coins=${b.coins} cash=${b.cash} zero=${b.zero} invite=${html`<${InviteBanner} nav=${nav} />`} />
    <${OnboardingLayer} scroller=${scroller} />
    <${FirstCashLayer} />
    <${CashoutLayer} />
    <${RouletteLayer} />
    ${start}
  </section>`;
}

// the "who is playing" sheet, once a launch when the app opened on Home: what to draw for it, or nothing
function useStart(nav, ask) {
  // "" (not asking), "in" (the sheet is up), "out" (on its way down)
  const [sheet, setSheet] = useState(() => { if (!ask || embed || !openedOnHome || asked) return ""; asked = true; return "in"; });
  const close = () => { setSheet("out"); setTimeout(() => setSheet(""), 500); };
  const dismiss = () => { close(); startAs(nav, player.scenario || "week"); };   // closed without choosing: the same player as last time
  return sheet ? html`<${StartSheet} nav=${nav} state=${sheet} close=${close} dismiss=${dismiss} />` : null;
}

// the balances. Coins: the onboarding's for a first-time player, the Referral's for a player of a week (both start from the Home's own
// number and count up as coins land), plus what the Cash Roulette has paid (core/roulette.js) and
// what the Lucky Draw, the missions and the streak add or take (core/coins.js). Cash: one wallet, the cash-out's
// (core/cashout.js), which the Cash out sheet pays out and the onboarding's claims, the Referral's and the Roulette's $2 add to; a
// first-time player's starts at the first cash out's scenario (become() in core/player.js).
function useBalances() {
  const ob = useOnboarding(), rf = useReferral(), co = useCashout();
  useRoulette(); useStore(coins);
  const total = coins.total;
  // the balance counts up when coins land, once they get there; a new run starts at its own number at once
  const shown = useCount(total, { ms: 800, delay: 700, up: true, run: ob ? ob.id : rf ? rf.id : 0 });
  return { ob, coins: fmt.coins(shown == null ? total : shown), cash: fmt.cash(co.balance), zero: !(co.balance > 0) };
}
