/* The Lucky Draw, July's event, from the Figma page "Home - Lucky Draw" (test file), after the team's own Lucky Draw: the page, opened by the
   Events July card, and its popups over every screen (LuckyDrawLayer, main.js), Lucky Draw 2 to 5. Its logic is core/lucky-draw.js. Each
   part is its Figma component, with the same properties: Lucky Draw/Header, Prize card, Step, Ticket row, Popup card, Coins. Placed in
   Figma pixels, 1080 wide (app/lucky-draw.css). */
import { html, useRef } from "../../vendor/htm-preact.js";
import { useStore } from "../core/store.js";
import { luckyDraw, PACKS, PRIZES, packOf, ticketsOf } from "../core/lucky-draw.js";
import { coins } from "../core/coins.js";
import { fmt } from "../core/format.js";
import { debug } from "../core/debug.js";
import { reducedMotion } from "../core/platform.js";
import { Countdown, useRemaining, words } from "../core/clock.js";
import { press, useCount, useEntered, BackButton } from "../ui/kit.js";
import { soon, toast } from "../ui/toast.js";
import { ClockIcon } from "../ui/screen-head.js";
import { TabBar } from "../ui/tab-bar.js";
import { at } from "../ui/onboarding-parts.js";
import { Burst, Confetti, LetterWave, useUp } from "../ui/motion.js";
import { PopupStage } from "../ui/popup-stage.js";

const A = (f) => "assets/lucky-draw/" + f;
const COIN = "assets/home/top-coin.png";
const noop = () => {};

/** the page's head (Figma "Lucky Draw/Header"): the big ticket and the logo on the purple sky, the month, when the winners are drawn, and the
    player's tickets (Owned) */
export function DrawHeader({ month = "July", time = "04:15:25", tickets = "x2", owned = true }) {
  const land = useUp(parseInt(String(tickets).replace(/\D/g, ""), 10) || 0, "land");
  return html`<header class="lk-head">
    <img class="f" style=${at(0, 0, 1080, 504)} src=${A("head-bg.webp")} alt="" />
    <svg class="f lk-wave" style=${at(0, 461, 1080, 207)} viewBox="0 0 1080 207" preserveAspectRatio="none" aria-hidden="true">
      <path class="w3" d="M0 0H1080V196C900 170 760 176 600 198C420 220 180 190 0 186Z" />
      <path class="w2" d="M0 0H1080V176C900 150 760 160 600 182C420 206 180 190 0 170Z" />
      <path class="w1" d="M0 0H1080V156C900 136 760 146 600 166C420 190 180 176 0 156Z" />
    </svg>
    <img class="f" style=${at(533, 12, 448, 383)} src=${A("big-ticket.webp")} alt="" />
    <h1 class="f lk-logo" style=${at(485, 132, 584, 390)}><img src=${A("logo.webp")} alt="Lucky Draw" /></h1>
    <span class="f lk-month" style=${at(196, 104, 300, 97)}></span>
    <img class="f" style=${at(226, 117, 70, 70)} src="assets/events/calendar.png" alt="" />
    <span class="t bold lk-purple" style=${at(316, 120, 160, 66, 52)}>${month}</span>
    <span class="t bold" style=${at(58, 428, 430, 60, 48)}>Winners drawn in:</span>
    <${ClockIcon} cls="f" style=${at(98, 509, 62, 62)} />
    <span class="t bold tick" style=${at(178, 502, 330, 76, 60)}>${time}</span>
    ${owned && html`<span class="f lk-owned" style=${at(868, 36, 150, 82)} aria-label=${`Your tickets: ${tickets}`}><span class="mo-here" ref=${land}>${tickets}</span></span>`}
  </header>`;
}

// each prize's picture on its card, in Figma's place
const PRIZE_PIC = { iPhone: ["prize-phone.webp", 37, 30, 290, 366], Cash: ["prize-cash.webp", 7, 8, 350, 432], MacBook: ["prize-laptop.webp", 17, 95, 330, 216] };

/** a prize (Figma "Lucky Draw/Prize card", Prize = iPhone, Cash or MacBook): its picture and its name; limited: how many there are (Count) */
export function PrizeCard({ prize = "iPhone", count = "x1", limited = true }) {
  const [pic, x, y, w, h] = PRIZE_PIC[prize];
  return html`<li class="lk-prize">
    <img class="f" style=${at(x, y, w, h)} src=${A(pic)} alt="" />
    <span class=${"lk-prize-foot" + (prize === "Cash" ? " big" : "")}>${PRIZES[prize].name}</span>
    ${limited && html`<span class="f lk-count" style=${at(255, 323, 97, 73)}>${count}</span>`}
  </li>`;
}

const STEP_PIC = { Coins: ["step-coins.webp", 24, 30, 292, 253], Tickets: ["ticket.webp", 45, 50, 250, 214], Prizes: ["trophy.webp", 10, 0, 320, 320] };
/** one of How it works' three steps (Figma "Lucky Draw/Step", Step = Coins, Tickets or Prizes) */
export function DrawStep({ step = "Coins" }) {
  const [pic, x, y, w, h] = STEP_PIC[step];
  return html`<li class="lk-step">
    <span class=${"f lk-circle " + step.toLowerCase()} style=${at(23, 10, 294, 294)}></span>
    <img class="f" style=${at(x, y, w, h)} src=${A(pic)} alt="" />
    <span class="t c bold" style=${at(0, 307, 340, 53, 42)}>Earn ${step}</span>
  </li>`;
}

// five tickets in a fan, each the ticket turned round its middle; x, y the middle, w one ticket's width (Figma's places, in its widths)
const FAN = [[.826, .666, 70], [.771, .622, 48], [.704, .6, 26], [.65, .622, 4], [.604, .677, -18]];
const Fan = ({ w = 160 }) => FAN.map(([x, y, a]) => html`<img class="f" style=${at(x * w - w / 2, y * w - w * .4385, w, w * .877) + `;rotate:${a}deg`} src=${A("ticket.webp")} alt="" />`);
const STACK = [[8, 6], [62, 2], [24, 30], [58, 54], [6, 58]];

/** a pack of tickets (Figma "Lucky Draw/Ticket row", Tickets = 1, 5, 20 or 100): the tickets, how many, what they cost; Selected: outlined
    and its price in pink; Not enough: the player's coins do not buy it */
export function TicketRow({ tickets = 5, selected = false, notEnough = false, onPick = noop }) {
  const p = packOf(tickets);
  return html`<button class=${"lk-row" + (selected ? " on" : "") + (notEnough ? " off" : "")} role="radio" aria-checked=${selected ? "true" : "false"} disabled=${notEnough}
      aria-label=${`${ticketsOf(p.n)} for ${fmt.coins(p.cost)} coins${notEnough ? ", not enough coins" : ""}`} onClick=${press(onPick)}>
    ${p.n === 1 ? html`<img class="f" style=${at(28, 18, 208, 189)} src=${A("ticket.webp")} alt="" />`
      : p.n === 5 ? html`<${Fan} />`
      : p.n === 20 ? STACK.map(([x, y]) => html`<img class="f" style=${at(x, y, 180, 160)} src=${A("ticket.webp")} alt="" />`)
      : html`<img class="f" style=${at(20, 20, 220, 189)} src=${A("tickets-heap.webp")} alt="" />`}
    <span class="t bold" style=${at(250, notEnough ? 61 : 81, 310, 66, 52)}>${ticketsOf(p.n)}</span>
    ${notEnough && html`<span class="t" style=${at(250, 130, 310, 45, 36)}>Not enough coins</span>`}
    <span class="f lk-price" style=${at(572, 0, 306, 228)}></span>
    <img class="f" style=${at(596, 66, 83, 97)} src=${COIN} alt="" />
    <span class="t c bold lk-white" style=${at(690, 81, 170, 66, 52)}>${p.price}</span>
  </button>`;
}

/** the popups' card (Figma "Lucky Draw/Popup card"), h tall, with the ticket and the logo over its top (Logo); x, y where it sits */
export const DrawCard = ({ logo = true, x = 0, y = 0, h = 1406 }) => html`<span class="f lk-card" style=${at(x, y, 956, h)}>
  ${logo && html`<img class="f" style=${at(202, -213, 552, 471)} src=${A("big-ticket.webp")} alt="" /><img class="f" style=${at(118, -65, 720, 480)} src=${A("logo.webp")} alt="Lucky Draw" />`}
</span>`;

/** the player's coins over a popup (Figma "Lucky Draw/Coins"), from the screen's left edge; spent: what was just paid, under them */
export const DrawCoins = ({ coins: n = "5,900,378", spent = "-500,000", showSpent = false, x = 0, y = 0 }) => html`<span class="f lk-coins" style=${at(x, y, 477, 170)}>
  <span class="t c bold tick" style=${at(20, 28, 330, 66, 52)}>${n}</span>
  <span class="t c" style=${at(20, 100, 437, 45, 36)}>Game coins</span>
  <img class="f" style=${at(362, 20, 68, 80)} src=${COIN} alt="" />
  ${showSpent && html`<span class="t c bold lk-spent" style=${at(20, 178, 437, 60, 48)}>${spent}</span>`}
</span>`;

const Button = ({ label, y, tone = "claim", off = false, onClick }) => html`<button class=${`f ob-btn tp-btn xp-btn ${tone}` + (off ? "" : tone === "go" ? " mo-highlight mo-shine" : " mo-highlight")} style=${at(132, y, 817, 184)} disabled=${off} onClick=${press(onClick)}><span>${label}</span></button>`;

/* ---------- the page (Figma "Lucky Draw/Page") ---------- */

/** what scrolls: the head, the prizes (swiped across), How it works, Buy tickets, the T&C */
export function DrawPage({ time = "04:15:25", tickets = "x2", onBuy = noop }) {
  return html`<div class="lk-page">
    <${DrawHeader} time=${time} tickets=${tickets} />
    <h2 class="lk-h2">Prizes</h2>
    <ul class="lk-prizes">
      <${PrizeCard} prize="iPhone" /><${PrizeCard} prize="Cash" limited=${false} /><${PrizeCard} prize="MacBook" />
    </ul>
    <h2 class="lk-h2 how">How it works:</h2>
    <ol class="lk-steps"><${DrawStep} step="Coins" /><${DrawStep} step="Tickets" /><${DrawStep} step="Prizes" /></ol>
    <button class="ob-btn tp-btn claim mo-highlight lk-buy" onClick=${press(onBuy)}><span>Buy tickets</span></button>
    <p class="lk-terms">Check our T&C <button onClick=${press(soon("Terms And Conditions"))}>here</button></p>
  </div>`;
}

export function LuckyDraw({ nav }) {
  useStore(luckyDraw);
  const root = useRef(null), sc = useRef(null), ready = useEntered(root), left = useRemaining("july", 60);
  return html`<section class=${"screen lk" + (ready ? " go" : "")} ref=${root} aria-label=${`Lucky Draw. Winners drawn in ${words(left)}`}>
    <div class="lk-scroll" ref=${sc}><${DrawPage} time=${html`<${Countdown} id="july" />`} tickets=${"x" + luckyDraw.state.tickets} onBuy=${() => luckyDraw.buy()} /></div>
    <${BackButton} nav=${nav} />
    <${TabBar} nav=${nav} on="events" onTop=${() => sc.current && sc.current.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" })} />
  </section>`;
}

/* ---------- the popups, each its Figma frame ---------- */

/** Lucky Draw 2: the packs, Buy for …; with coins for none of them (pick null), Earn coins, which goes to the Home's games */
export const BuyPopup = ({ pick = 5, total = 5900378, off = false, onPick = noop, onBuy = noop, onEarn = noop }) => html`
  <${DrawCoins} coins=${fmt.coins(total)} x=${19} y=${331} />
  <${DrawCard} logo=${false} x=${62} y=${584} h=${1614} />
  <div role="radiogroup" aria-label="How many tickets">${PACKS.map((p, i) => html`<span class="f" style=${at(101, 626 + 257 * i, 878, 228)}>
    <${TicketRow} tickets=${p.n} selected=${pick === p.n} notEnough=${p.cost > total} onPick=${() => onPick(p.n)} /></span>`)}</div>
  <img class="f" style=${at(94, 1638, 331, 331)} src=${A("trophy.webp")} alt="" />
  <p class="t lk-more" style=${at(440, 1705, 530, null, 42)}>The more tickets you own, the higher the chances to win!</p>
  ${pick ? html`<${Button} label=${`Buy for ${packOf(pick).price}`} y=${1975} off=${off || packOf(pick).cost > total} onClick=${onBuy} />`
    : html`<${Button} label="Earn coins" tone="go" y=${1975} off=${off} onClick=${onEarn} />`}
  <p class="t c lk-agree" style=${at(0, 2230, 1080, 78, 42)}>By proceeding you agree with <button disabled=${off} onClick=${press(soon("Terms And Conditions"))}>our T&C</button></p>`;

/** Lucky Draw 3: You purchased! and the tickets; the coins count down to what is left */
export function PurchasedPopup({ pick = 5, total = 5400378, live = true, onCollect = noop }) {
  const cost = packOf(pick).cost, n = useCount(live ? total : total + cost, { ms: 900, from: total + cost, delay: 250 });
  return html`
  <${DrawCoins} coins=${fmt.coins(n)} spent=${"-" + fmt.coins(cost)} showSpent x=${19} y=${240} />
  <${DrawCard} x=${62} y=${687} />
  <h2 class="t c xp-title white" style=${at(62, 1110, 956, 113, 72)}>You purchased!</h2>
  <span class="f xp-pop-in" style=${at(312, 1190, 460, 440)}>${pick === 5 ? html`<span class="f" style=${at(-8, 15, 330, 330)}><${Fan} w=${330} /></span>`
    : html`<img class="f lk-contain" style=${at(30, 20, 400, 400)} src=${A(pick === 1 ? "ticket.webp" : "tickets-heap.webp")} alt="" />`}</span>
  <p class="t c trv-num xp-title" style=${at(62, 1640, 956, 157, 100)}>+${ticketsOf(pick)}</p>
  <${Button} label="Collect" y=${1832} off=${!live} onClick=${onCollect} />`;
}

/** Lucky Draw 4: the gift, floating */
export const WonPopup = ({ live = true, onShow = noop }) => html`
  <${DrawCard} logo=${false} x=${62} y=${687} />
  ${live && html`<${Burst} x=${540} y=${1360} delay=${0.15} />`}
  <h2 class="t c trv-num xp-title" style=${at(62, 760, 956, 157, 100)}><${LetterWave} text="You won a prize!" from="middle" step=${35} /></h2>
  <span class="f xp-pop-in" style=${at(110, 930, 860, 860)}><img class="lk-full mo-bob" src=${A("gift.webp")} alt="A gift" /></span>
  <${Button} label="Show me!" y=${1832} off=${!live} onClick=${onShow} />`;

/** Lucky Draw 5: the prize out of the open box, and where to claim it */
export function PrizePopup({ prize = "Cash", live = true, onOpen = noop, onLater = noop }) {
  const [pic] = PRIZE_PIC[prize];
  return html`
  <${DrawCard} logo=${false} x=${62} y=${687} />
  ${live && html`<${Burst} x=${540} y=${1160} delay=${0.1} />`}
  <h2 class="t c trv-num xp-title" style=${at(62, 740, 956, 157, 100)}><${LetterWave} text=${PRIZES[prize].won} from="middle" step=${35} /></h2>
  <img class="f" style=${at(140, 1180, 800, 456)} src=${A("gift-open.webp")} alt="" />
  <img class="f lk-contain lk-out" style=${at(330, 900, 420, 519)} src=${A(pic)} alt=${PRIZES[prize].name} />
  <p class="t c xp-text" style=${at(150, 1610, 780, null, 42)}>To claim your prize, go to your email. We’ve sent you instructions on how to get it.</p>
  <${Button} label="Open email" y=${1832} off=${!live} onClick=${onOpen} />
  <button class="t c tp-close xp-link" style=${at(440, 2141, 200, 78, 48)} disabled=${!live} onClick=${press(onLater)}>Later</button>`;
}

const NAME = { buy: "Buy tickets", purchased: "You purchased!", won: "You won a prize!", prize: "Your prize" };
const PAD = { buy: 60, purchased: 190, won: 260, prize: 160 };

/** the popups, over every screen (main.js). They are put away when the player leaves the page they are on */
export function LuckyDrawLayer({ nav }) {
  useStore(luckyDraw); useStore(coins); useStore(nav);
  const s = luckyDraw.state, here = !!nav.route && nav.route.pattern === "/events/lucky-draw";
  const kind = here ? s.popup : null, close = () => luckyDraw.close();
  return html`${Object.keys(NAME).map((k) => html`<${PopupStage} key=${k} value=${kind === k && { pick: s.pick, prize: s.prize }} label=${NAME[k]} pad=${PAD[k]} onClose=${close}>${(v, on) => html`
    ${k === "buy" && html`<${BuyPopup} pick=${v.pick} total=${on ? coins.total : Math.max(coins.total, v.pick ? packOf(v.pick).cost : 0)} off=${!on} onPick=${(n) => luckyDraw.pick(n)} onBuy=${() => luckyDraw.pay()} onEarn=${() => { luckyDraw.close(); nav.home(); }} />`}
    ${k === "purchased" && html`<${PurchasedPopup} pick=${v.pick} total=${coins.total} live=${on} onCollect=${() => luckyDraw.collect()} />`}
    ${k === "won" && html`<${WonPopup} live=${on} onShow=${() => luckyDraw.show()} />`}
    ${k === "prize" && html`<${PrizePopup} prize=${v.prize} live=${on} onOpen=${() => { luckyDraw.close(); toast("Your email opens here"); }} onLater=${close} />`}`}<//>`)}
    ${(kind === "won" || kind === "prize") && html`<${Confetti} delay=${0.2} />`}`;
}

/** its groups in the debug dashboard: the draw's end, which is weeks away */
export function luckyDrawFeature() {
  debug.set("lucky-draw", { title: "Lucky Draw", scope: ["/events/lucky-draw"], items: [
    { label: "You win $100", run: () => luckyDraw.win("Cash") },
    { label: "You win the iPhone", run: () => luckyDraw.win("iPhone") },
    { label: "Start again", run: () => { luckyDraw.reset(); coins.reset(); } },
  ] });
}
