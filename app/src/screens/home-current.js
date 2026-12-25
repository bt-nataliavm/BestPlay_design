/* The Home as the app looks today (Figma "Home - First cash out current", "Current UI/Home screen": the
   frames of its section "Home screen"): the app's only Home (our new Home, "Home/Screen", is in Figma only), and every flow plays here: the onboarding and the
   first cash out, the Cash out, the Referral, the Treasure Trove (through the head, while the event is on, and the Events tab) and the
   Help (through the Profile tab).

   Top to bottom, as the frame has it, in its own Figma pixels (1080 wide: .hc-k gives these parts --u for that width, app/home.css):
     - the head: the blue with its wave (HeadWave: Figma "wave", its three layers drawn here) and the games drawn on it (the pattern, a
       picture), the top card (TopCard: the coins, the time to the next conversion, Cash out), the first cash out's bar under it for the first-time player (CurrentCashBar, screens/first-cash-ui.js), Double Your Coins and the streak
       (pictures; they open 2X Coins and the Bonus streak, screens/bonuses.js). Without the bar the two move up by its height and the blue with them, so its wave stays 79 under the streak.
       While the Treasure Trove is on (for every player in the app, core/trove.js; Figma Event = On) the event is in the head
       (EventHead: Figma "Current UI/Event head"): the forest, the event's title and timer and the fox at the top, which open the event,
       the head's teal in place of the blue (EventWave: its Wave, 58 under the streak), and the top card and all under it 160 lower (EV);
       folded, the event stays in the head, its title on one line
     - the card, 122 under the streak: the onboarding's (CashCard, screens/first-cash-ui.js) until its $5
       is collected, or else Shortcut to big money! with its missions (Shortcut, screens/bonuses.js); the Referral's banner (InviteBanner, screens/referral-ui.js) above it
       while a friend flow is on
     - Turn on notifications (CurrentAlerts, screens/first-cash-ui.js) while the first-time player has notifications off
     - the rest of the page, the Mission Board to the games (a picture; MissionBoard): the board's two tiles are buttons, Best Maker
       opens Tasks (#/tasks) and Cash Rewards the Money Safe (#/safe), the popups over the Home (screens/tasks.js), in the app and in
       every flow of the website
   The tabs (TabBar in ui/tab-bar.js, the same bar as Events', the Leaderboard's and the Profile's: Home, Cashout, Events, Leaderboard,
   Profile) stay at the foot. The head stays at the top as the page scrolls under it, just under the phone's status bar, its colour
   filling the status bar's room above it (the blue, the event's teal; with the event on, the forest runs up behind the status bar), and folds
   as the page scrolls (Head=Folded, the frame "Home · Scrolled · the head folded"): see CurrentHome.

   The parts that are not live are pictures exported from the frame (app/assets/home-current/, masters in tools/assets/home-current/):
   this UI is not built from our library. What a player can change is live: the coins, the cash, the time, the bar, the card. */
import { html, useRef, useEffect } from "../../vendor/htm-preact.js";
import { press } from "../ui/kit.js";
import { toast } from "../ui/toast.js";
import { TabBar } from "../ui/tab-bar.js";
import { reducedMotion } from "../core/platform.js";
import { useRemaining, hm, Countdown, words } from "../core/clock.js";
import { useStore } from "../core/store.js";
import { trove } from "../core/trove.js";
import { TroveTitle } from "../ui/trove-title.js";
import { ForestLight, FoxSack, useArrivals } from "../ui/forest.js";
import { Qualification } from "../ui/qualification.js";
import { at, fold } from "../ui/onboarding-parts.js";
import { useOnboarding } from "./onboarding-ui.js";
import { CashCard, CurrentCashBar, CurrentAlerts, useFirstCash } from "./first-cash-ui.js";
import { firstCash } from "../core/first-cash.js";
import { bonuses, STREAK } from "../core/bonuses.js";
import { Shortcut, StreakClaimed } from "./bonuses.js";

const A = (f) => "assets/home-current/" + f;
const H = (f) => "assets/home/" + f;   // the event's forest, the Events August card's and the Trove header's too
const BAR = 116;   // the first cash out's bar, under the top card: what the parts under it move down by
const EV = 160;    // the Treasure Trove in the head (Figma Event = On): what the top card and all under it move down by

/** the top card (Figma "Current UI/Top card", on "Current UI/Home screen" at 21, 154): the coins with the coin, Game coins;
    the time to the next conversion, Converts in, on the grey pill with the green arrow; Cash out, the cash on the green button. bar: the
    first cash out's bar is under it (its foot is square, the bar takes the corners). still: drawn only, nothing to press or for the
    coach to point at (the Storybook; the Referral's Cash landed draws one over its dim); mark: names Cash out for the coins that fly
    to it (data-rf). Size Small (the
    Home screen's Head=Folded, the head folded as the page scrolls): 993 wide, the pill and the button lower, the words under the numbers
    gone; it folds there with --hp (0 Full, 1 Small), the card staying where it is. lit: the onboarding's tour has the coins turning into
    cash lit, the pill in gold. Its two halves are the tour's places to light: the coins, and the pill with Cash out. ev: the event is in
    the head (EV): open, the card is that much lower (Figma 21, 314), and it folds up to its place */
export function TopCard({ coins = "236,378", cash = "$99,99", zero = false, bar = false, lit = false, still = false, mark = null, ev = 0, onCash }) {
  const left = useRemaining("convert", 60), time = hm(left).replace(/m$/, "");
  const Cash = still ? "div" : "button", live = (v) => (still ? null : v);   // a still copy carries none of the Home's marks
  return html`<div class=${"f hc-top" + (bar ? " bar" : "") + (lit ? " lit" : "")} style=${fold([21, 154 + ev, 1038, 170], [40, 154, 993, 137])} data-home=${live("head")}>
    ${!still && html`<span class="f hc-spot" style=${fold([0, 0, 409, 170], [0, 0, 389, 137])} data-coach="coins"></span>
      <span class="f hc-spot" style=${fold([409, 0, 629, 170], [389, 0, 604, 137])} data-coach="money"></span>`}
    <span class="f hc-pill" style=${fold([409, 8, 204, 153], [389, 8, 204, 115])} data-coach=${live("convert")}></span>
    <svg class="f hc-arrow" style=${fold([481, 16, 66.93, 28.14], [461, 16, 66.93, 28.14])} viewBox="0 0 66.93 28.14" aria-hidden="true">
      <path d="M64.64 16.36L44.99 23.13L48.95 2.72Z M.01 7.94C.01 7.94 14.49 6.35 26 6.98C37.51 7.6 50.03 10.41 50.03 10.41L48.74 14.89C48.74 14.89 37.07 14.16 26.08 15.35C15.09 16.54.12 21.05.12 21.05Z" />
    </svg>
    <span class="t c mid tick hc-time" style=${fold([412, 42, 200, 50], [392, 42, 200, 50], 42)}>${time}</span>
    <span class="t c mid hc-under conv" style=${at(385, 85, 254, 56, 28)}>Converts in</span>
    <span class="f hc-coins" style=${fold([72, 28, 307, 69], [52, 28, 307, 69])}>
      <span class="hc-num" style="--fs:52">${coins}</span>
      <img src="assets/tasks/coin.svg" alt="" data-fly=${still ? null : "balance"} />
    </span>
    <span class="t c mid hc-under" style=${at(76, 99, 254, 56, 36)}>Game coins</span>
    <${Cash} class=${"f hm-btn hc-cash" + (zero ? " zero" : "")} style=${fold([644, 13, 379, 144], [624, 13, 350, 102])} data-home=${live("cash")} data-rf=${mark}
        aria-label=${still ? null : "Cash out " + cash} onClick=${still ? null : press(onCash)}>
      <span class="t c mid" style=${fold([69, 15, 241, 69], [64, 18, 223, 49], 52)}>${cash}</span>
      <span class="t c mid hc-under" style=${at(89, 86, 202, 55, 36)}>Cash out</span>
    </${Cash}>
  </div>`;
}

/** the card under the head: the onboarding's until its $5 is collected (and while the first cash out waits), else Shortcut to big
    money! */
function Card() {
  const o = useOnboarding(), f = useFirstCash();
  if (o && o.card && !firstCash.ready && !(f && f.paid)) return html`<section class="hc-k hc-card" aria-label="Your tasks"><${CashCard} s=${o} /></section>`;
  return html`<section class="hc-k hc-card hc-short" aria-label="Shortcut to big money!"><${Shortcut} /></section>`;
}

/** the Treasure Trove in the head while the event is on (Figma "Current UI/Event head", on "Current UI/Home screen" Event = On): the
    forest at the head's top, the event's title with its timer (Trove/Title, Show = Prize: TroveTitle, ui/trove-title.js, shared with
    the Events August card and the Trove's header) and the fox with his sack, the Trove header's pictures; they open the Treasure Trove
    (onOpen: the first time, the intro comes up before it, core/trove.js ask()). As the head folds they go up only by the event's room
    (EV, so the forest stays behind the folded head: Figma Head = Folded), the title and the fox fading as Double Your Coins does
    (.hc-full) and the title coming on one line above the top card (Trove/Title Show = Line, .hc-evline), as the small Double Your
    Coins does (.hc-small). Once the event has ended and the next one is not ready (core/trove.js, phase
    "ended": Figma Trove 15) the title has no timer, Event Ended is in its place, beside Prize (Trove/Qualification, ui/qualification.js),
    and they open Previous rewards (onRewards). ended, timer: the event's unless given (the Storybook's controls: the title's Timer) */
export function EventHead({ onOpen, onRewards = onOpen, ended, timer }) {
  const left = useRemaining("event", 60);   // the words are kept to the minute; the timer counts the seconds
  useStore(trove);
  const over = ended ?? trove.state.phase === "ended", btn = useRef(null), wave = useArrivals(btn);
  const said = over ? "The $4,000 Treasure Trove: the event has ended. See previous rewards."
    : `The $4,000 Treasure Trove: win the $4,000 prize. Ends in ${words(left)}.`;
  return html`
    <img class="f hc-forest hc-up" style=${at(0, 0, 1080, 553)} src=${H("banner-bg.webp")} alt="" draggable="false" />
    <${ForestLight} x=${0} y=${0} w=${1080} h=${553} cls="hc-up" />
    <button class=${"f hm-btn hc-ev hc-up hc-full" + (over ? " over" : "")} style=${at(0, 0, 1080, 441)} aria-label=${said} onClick=${press(over ? onRewards : onOpen)} ref=${btn}>
      <${FoxSack} x=${500} y=${25} w=${520} h=${416} still=${over} />
      <${TroveTitle} x=${57} y=${29} timer=${timer ?? !over} time=${html`<${Countdown} id="event" />`} wave=${over ? 0 : wave} />
      ${over && html`<${Qualification} status="ended" x=${231} y=${212} />`}
    </button>
    <button class="f hm-btn hc-evline hc-small" style=${at(0, 0, 1080, 150)} aria-label=${said} onClick=${press(over ? onRewards : onOpen)}>
      <${TroveTitle} show="Line" x=${44} y=${17} timer=${timer ?? !over} time=${html`<${Countdown} id="event" />`}>
        ${over && html`<span class="hc-evend"><${Qualification} status="ended" /></span>`}
      <//>
    </button>`;
}

/* the forest's light and the fox's heaves, bills and blink are ui/forest.js's (ForestLight, FoxSack), the same on the event's page
   (Trove/Header); the prize waves as the Home comes into view (useArrivals) */

/** the head's teal while the event is on (Figma: the Wave of "Current UI/Home screen" Event = On, pinned to the head's foot): the deep
    teal (wave_1, cyan/700, which the forest's foot fades into) over two lighter waves turned round (wave 2, cyan/550 at 75%, and wave_3,
    green/150 at 70%), drawn as their shapes, so the page goes under the wave; 58 under the streak. dy: up by the bar's height without
    the bar (the forest stays). It goes up with the page as the head folds (.hc-up) */
export const EventWave = ({ dy = 0 }) => html`
  <svg class="f hc-wave ev hc-up" style=${at(0, dy, 1080, 1093)} viewBox="0 0 1080 1093" aria-hidden="true">
    <path class="w3" opacity=".7" transform="matrix(-1 0 0 1 1088 653)" d="M0 0H1089V419.2C1089 419.2 922.12 440 788.52 440C594.95 440 385.45 411.68 192.09 419.2C85.88 423.33 0 438.61 0 438.61V0Z" />
    <path class="w2" opacity=".75" transform="matrix(-1 0 0 1 1084 641)" d="M0 0H1089V423.53C1089 423.53 931.7 445 798.1 445C604.53 445 492.55 419.68 302 412.56C118.48 405.71 0 427.18 0 427.18V0Z" />
    <path class="w1" transform="translate(-2 0)" d="M0 916H1083V1065.27C1083 1065.27 922.05 1036.56 789.19 1036.56C596.69 1036.56 466.56 1068.02 274.26 1073.67C168.64 1076.78 0 1056.79 0 1056.79V916Z M1 0H1082V930H1V0Z" />
  </svg>`;

/** the head's blue with its wave (Figma "wave", on "Home - First cash out current"): the blue (wave_1, blue/550) over two of the deeper
    blue (wave 2 and wave_3, blue/550 at 50% and 45%, turned round), drawn as their shapes, so the page that scrolls under the head goes
    under the wave itself; then the games drawn on the blue (the pattern, a picture: white, faint), from the blue's top. dy: up by the
    bar's height without the bar. Both go up with the page as the head folds (.hc-up). The blue is 1074 wide in Figma: it is drawn the screen's width, so no light line shows at
    its right edge */
export const HeadWave = ({ dy = 0 }) => html`
  <svg class="f hc-wave hc-up" style=${at(0, -10 + dy, 1080, 964)} viewBox="0 -10 1080 964" preserveAspectRatio="none" aria-hidden="true">
    <path class="deep" opacity=".45" transform="translate(1080 -2.5) scale(-1 1)" d="M0 0H1080V935.702C1080 935.702 914.5 956.5 782 956.5C590.036 956.5 382.265 928.182 190.5 935.702C85.1678 939.832 0 955.113 0 955.113V0Z" />
    <path class="deep" opacity=".5" transform="translate(1080 -6) scale(-1 1)" d="M0 0H1080V931.527C1080 931.527 924 953 791.5 953C599.536 953 488.476 927.677 299.5 920.562C117.5 913.708 0 935.182 0 935.182V0Z" />
    <path class="blue" transform="translate(0 -10) scale(1.00559 1)" d="M0 0H1074V936.294C1074 936.294 914.392 907.678 782.628 907.678C591.73 907.678 462.68 939.04 271.981 944.674C167.234 947.768 0 927.848 0 927.848V0Z" />
  </svg>
  <img class="f hc-pattern hc-up" style=${at(-8, -10 + dy, 1095, 813)} src=${A("pattern.webp")} alt="" draggable="false" />`;

const FOLD = 325;   // how far the page scrolls while the head folds: the streak's foot (875) up to the small Double Your Coins' (550)

/** the Home's parts, in the Home's screen (Home in screens/home.js, which adds the layers over it): the page that scrolls (scroller:
    its ref, for the coach marks and the Home tab), from the screen's top, its head under the phone's status bar and its colour above it,
    and the tabs. coins, cash: the balances as the Home shows them;
    zero: no cash yet; invite: the Referral's banner, or nothing. While the Treasure Trove is on, the event is in the head (EventHead,
    EventWave) and the top card and all under it are EV lower; the head folds over EV more of the scroll, the card coming up to its place.
    The head stays at the top as the page scrolls under it, and folds as it goes (--hp, 0 to 1 over the first FOLD of the scroll): the top card and the bar to their Size Small, Double Your Coins and the
    streak go up with the page and fade, the small Double Your Coins comes, and the blue with its wave goes up with the page to sit under
    it; the page goes on scrolling under the wave. A scroll the player lets go of with the head half folded ends open or folded,
    whichever is nearer, as a phone's large title does (only the player's own: the coach's and the flying bills' scrolls stop where
    they stop) */
/* the rest of the page under the card (a picture, rest.webp: the Mission Board to the end of the games), with the Mission Board's two
   tiles on it as buttons, their own pictures where the long one has them (in picture pixels, 1074 wide): Best Maker opens Tasks, Cash
   Rewards the Money Safe, the popups over the Home */
const TILES = [
  ["best-maker.webp", 12, "Best Maker: tasks", "/tasks"],
  ["cash-rewards.webp", 552, "Cash Rewards: the Money Safe", "/safe"],
];
const pct = (v, of) => `${((v / of) * 100).toFixed(4)}%`;
function MissionBoard({ nav }) {
  return html`<div class="hc-rest">
    <img src=${A("rest.webp")} width="1074" height="5424" alt="" loading="lazy" decoding="async" />
    ${TILES.map(([pic, x, label, to]) => html`<button class="hm-btn hc-tile" aria-label=${label}
      style=${`left:${pct(x, 1074)};top:${pct(140, 5424)};width:${pct(510, 1074)};height:${pct(432, 5424)}`} onClick=${press(() => nav.go(to))}>
      <img src=${A(pic)} width="510" height="432" alt="" loading="lazy" decoding="async" />
    </button>`)}
  </div>`;
}

export function CurrentHome({ nav, scroller, coins, cash, zero = false, invite = null }) {
  const f = useFirstCash(), o = useOnboarding(), head = useRef(null);
  useStore(trove);   // the event is in the head while it is on
  useStore(bonuses);
  const b = bonuses.state;
  const openStreak = () => bonuses.openStreak() || toast(`Come back tomorrow for day ${STREAK.day + 1}`);
  const lit = !!o && o.step === "tour" && o.tour === 1;   // the tour's coins turning into cash: the pill in gold
  const bar = !!f && !f.paid, dy = bar ? 0 : -BAR;   // without the bar the double, the streak and the picture move up
  const event = !!trove.state.on, ev = event ? EV : 0;   // the event in the head: the top card and all under it lower
  const glide = (top) => scroller.current && scroller.current.scrollTo({ top, behavior: reducedMotion() ? "auto" : "smooth" });
  const openCash = () => firstCash.openCash();   // the run's sheet before the first cash out, else the Cash out sheet
  useEffect(() => {
    const sc = scroller.current, hd = head.current;
    if (!sc || !hd) return;
    let raf = 0, was = null, fold = 0, user = false, held = false, input = 0, idle = 0;
    const set = () => {
      raf = 0;
      const hp = fold ? Math.max(0, Math.min(1, sc.scrollTop / fold)) : 0, min = hp > 0.5;
      hd.style.setProperty("--hp", hp.toFixed(4));
      // what has faded out takes no tap, no focus and is not read out: the big Double Your Coins and the streak folded, the small one open
      if (min !== was) {
        was = min; hd.classList.toggle("min", min);
        hd.querySelectorAll(":scope > .hc-full").forEach((b) => (b.inert = min));
        hd.querySelectorAll(":scope > .hc-small").forEach((b) => (b.inert = !min));
      }
    };
    const size = () => { fold = ((FOLD + ev) * hd.offsetWidth) / 1080; set(); };   // the fold in the screen's own pixels
    // the scroll has ended, the finger off: if the player scrolled it (a finger on the page, a wheel, a key) and the head is half
    // folded, the head goes on to the nearer end. A scroll the app made (the coach's, the flying bills') stays where it stops
    const settle = () => {
      if (held) return;
      const mine = user;
      user = false;
      const y = sc.scrollTop;
      if (mine && y > 1 && y < fold - 1) glide(y < fold / 2 ? 0 : fold);
    };
    // the end of a scroll: scrollend where the browser has it, and else (and as a backstop) a short pause in its scroll events
    const wait = () => { clearTimeout(idle); idle = setTimeout(settle, 140); };
    const on = () => {
      if (held || performance.now() - input < 300) user = true;
      if (!raf) raf = requestAnimationFrame(set);
      if (user) wait();
    };
    const evs = [["scroll", on], ["scrollend", settle],
      ["touchstart", () => { held = true; }], ["touchend", () => { held = false; if (user) wait(); }], ["touchcancel", () => { held = false; if (user) wait(); }],
      ["wheel", () => { input = performance.now(); }], ["keydown", () => { input = performance.now(); }]];
    evs.forEach(([e, f]) => sc.addEventListener(e, f, { passive: true }));
    addEventListener("resize", size);
    size();
    return () => {
      evs.forEach(([e, f]) => sc.removeEventListener(e, f));
      removeEventListener("resize", size); cancelAnimationFrame(raf); clearTimeout(idle);
    };
  }, [ev]);
  return html`
    <div class="hm-scroll hc-scroll" ref=${scroller}>
      <header class=${"hc-k hc-head" + (event ? " ev" : "")} ref=${head} style=${`--hh:${875 + dy + ev};--fold:${FOLD + ev};--ev:${ev}`}>
        ${event ? html`<${EventWave} dy=${dy} /><${EventHead} onOpen=${() => trove.ask() || nav.go("/trove")} onRewards=${() => nav.go("/trove/rewards")} />`
          : html`<${HeadWave} dy=${dy} />`}
        <button class="f hm-btn hc-pic hc-up hc-full" style=${at(18, 452 + dy + ev, 1045, 202)} aria-label="Double Your Coins!" data-coach="double" onClick=${press(() => bonuses.openDouble())}>
          <img src=${A("double.webp")} alt="" />
        </button>
        <button class="f hm-btn hc-pic hc-up hc-full streak" style=${at(5, 647 + dy + ev, 1051, 228)} aria-label="Streak" onClick=${press(openStreak)}>
          <img src=${A("streak.webp")} alt="" />
          ${b.streak && html`<${StreakClaimed} />`}
        </button>
        <button class="f hm-btn hc-pic hc-small" style=${at(42, 415 + dy, 995, 135)} aria-label="Double Your Coins!" onClick=${press(() => bonuses.openDouble())}>
          <img src=${A("double-small.webp")} alt="" />
        </button>
        <${TopCard} coins=${coins} cash=${cash} zero=${zero} bar=${bar} lit=${lit} ev=${ev} onCash=${openCash} />
        <${CurrentCashBar} y=${323 + ev} />
      </header>
      ${invite}
      <${Card} />
      <${CurrentAlerts} />
      <${MissionBoard} nav=${nav} />
    </div>
    <${TabBar} nav=${nav} on="home" onTop=${() => glide(0)} />`;
}
