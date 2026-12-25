/* The Home's bonuses, from the Figma page "Home - Bonuses" (test file), after the team's own designs: 2X Coins (Double Your Coins opens it),
   the Bonus streak (the streak), Shortcut to big money! with its missions (the card on the Home) and Rate us (the Profile). Their popups
   are over every screen (BonusesLayer, main.js), the logic in core/bonuses.js. Each part is its Figma component with the same
   properties: Double coins/Popup card and Timer, Streak/Flame, Shortcut/Card, Mission and Popup card, Rate us/Sheet and Star. Placed in
   Figma pixels, 1080 wide (app/bonuses.css; the popups' frame is app/lucky-draw.css's .xp-…). */
import { html, useEffect, useRef, useState } from "../../vendor/htm-preact.js";
import { useStore } from "../core/store.js";
import { bonuses, MISSIONS, STREAK } from "../core/bonuses.js";
import { fmt } from "../core/format.js";
import { debug } from "../core/debug.js";
import { Countdown } from "../core/clock.js";
import { press, useCount, Fragment } from "../ui/kit.js";
import { toast } from "../ui/toast.js";
import { ClockIcon } from "../ui/screen-head.js";
import { at, VideoIcon, WaitLine } from "../ui/onboarding-parts.js";
import { Burst, LetterWave, useUp } from "../ui/motion.js";
import { flyTo, rectOf } from "../ui/fly.js";
import { PopupStage } from "../ui/popup-stage.js";

const A = (f) => "assets/bonuses/" + f;
const COIN = "assets/home/top-coin.png";
const noop = () => {};

const Button = ({ label, y, tone = "claim", video = false, off = false, onClick = noop }) => html`<button class=${`f ob-btn tp-btn xp-btn ${tone}` + (off ? "" : tone === "go" ? " mo-highlight mo-shine" : " mo-highlight")}
  style=${at(132, y, 817, 184)} disabled=${off} onClick=${press(onClick)}><span>${label}</span>${video && html`<${VideoIcon} w=${95} h=${63} />`}</button>`;
const Link = ({ label, y, off, onClick = noop }) => html`<button class="t c tp-close xp-link" style=${at(400, y - 9, 280, 78, 48)} disabled=${off} onClick=${press(onClick)}>${label}</button>`;

/* ---------- 2X Coins ---------- */

/** how long 2X runs (Figma "Double coins/Timer") */
export const DoubleTimer = ({ time = "23:59:59", x = 0, y = 0 }) => html`<span class="f bo-timer" style=${at(x, y, 497, 127)}>
  <span class="t c bold tick" style=${at(0, 4, 497, 76, 60)}>${time}</span>
  ${["H", "M", "S"].map((l, i) => html`<span class="t c" style=${at(124 + 100 * i, 74, 50, 45, 36)} aria-hidden="true">${l}</span>`)}
</span>`;

/** 2X's card (Figma "Double coins/Popup card"): the fox behind it, the pink, the white hill, 2X COINS and its timer */
export const DoubleCard = ({ eyebrow = "LIMITED EVENT", time = "23:59:59", x = 0, y = 0 }) => html`<span class="f" style=${at(x, y, 956, 1406)}>
  <img class="f bo-fox" style=${at(146, -602, 665, 700)} src=${A("fox-2x.webp")} alt="" />
  <span class="f bo-double" style=${at(0, 0, 956, 1406)}><span class="f bo-hill" style=${at(-428, 584, 1813, 1311)}></span></span>
  <span class="t c bold" style=${at(0, 40, 956, 60, 48)}>${eyebrow}</span>
  <h2 class="t c xp-title white" style=${at(0, 120, 956, 157, 100)}><em>2X</em> COINS</h2>
  <${DoubleTimer} time=${time} x=${230} y=${315} />
</span>`;

/** Double coins 1 to 3: state is start, active or earned; earned: what the games paid, struck out, and twice that */
export function DoublePopup({ state = "start", time = "24:00:00", earned = 50000, live = true, onStart = noop, onOk = noop, onSkip = noop }) {
  const n = useCount(live ? earned * 2 : earned, { ms: 900, from: earned, delay: 400 });
  return html`<${DoubleCard} eyebrow=${state === "start" ? "START AHEAD" : "LIMITED EVENT"} time=${time} x=${62} y=${687} />
  ${state === "start" && html`<p class="t c bo-navy xp-text" style=${at(170, 1400, 740, null, 48)}>You have 24 hours to double all the coins you earn playing your favourite games</p>`}
  ${state === "active" && html`<${Fragment}><p class="t c bold bo-pink" style=${at(62, 1420, 956, 91, 72)}>Bonus is active!</p><p class="t c bo-navy" style=${at(62, 1552, 956, 60, 48)}>Play games to earn coins</p></${Fragment}>`}
  ${state === "earned" && html`<${Fragment}>
    <p class="t c bold bo-pink" style=${at(62, 1386, 956, 66, 52)}>So far, you’ve earned</p>
    <p class="t c bold bo-was" style=${at(62, 1480, 956, 91, 72)}>+${fmt.coins(earned)}</p>
    <p class="f bo-now"  style=${at(62, 1610, 956, 126)}><span class="tick">+${fmt.coins(n)}</span><img src=${COIN} alt="" /></p></${Fragment}>`}
  ${state === "start" ? html`<${Fragment}><${Button} label="Start now!" tone="go" video y=${1832} off=${!live} onClick=${onStart} /><${Link} label="Skip" y=${2140} off=${!live} onClick=${onSkip} /></${Fragment}>`
    : html`<${Button} label="Awesome!" tone="go" y=${1832} off=${!live} onClick=${onOk} />`}`;
}

/* ---------- the Bonus streak ---------- */

/** the flame with the day in it (Figma "Streak/Flame": Day) */
export const Flame = ({ day = "2", x = 0, y = 0 }) => html`<span class="f xp-pop-in" style=${at(x, y, 760, 772)}>
  <img class="f mo-bob" style=${at(111, 20, 537, 700)} src=${A("flame.webp")} alt="" />
  <span class="t c xp-title white" style=${at(197, 440, 366, 157, 100)}>${day}</span>
</span>`;

export const StreakPopup = ({ day = STREAK.day, longest = STREAK.longest, pay = STREAK.pay, live = true, payRef, onClaim = noop, onLater = noop }) => html`
  <h2 class="t c xp-title white" style=${at(0, 250, 1080, 157, 100)}><${LetterWave} text="Bonus" /></h2>
  <p class="t c trv-num xp-title" style=${at(0, 407, 1080, 157, 100)}>streak</p>
  <p class="t c" style=${at(0, 610, 1080, 60, 48)}>Longest streak:</p>
  <p class="t c bold bo-green" style=${at(0, 680, 1080, 76, 60)}>${longest} days</p>
  <${Flame} day=${day} x=${160} y=${800} />
  <span class="f bo-pay" style=${at(259, 1600, 562, 153)} ref=${payRef}>
    <span class="t c xp-title white" style=${at(71, -2, 220, 157, 100)}>+${pay}</span>
    <img class="f" style=${at(341, 20, 96, 112)} src=${COIN} alt="" /><img class="f" style=${at(396, 20, 96, 112)} src=${COIN} alt="coins" />
  </span>
  <${Button} label="Claim!" video y=${1890} off=${!live} onClick=${onClaim} />
  <${Link} label="Later" y=${2140} off=${!live} onClick=${onLater} />`;

/** over the streak picture's CLAIM! on the Home, once today's coins are claimed (in the picture's pixels, 1051 x 228) */
export const StreakClaimed = () => html`<span class="f bo-claimed" style=${at(193, 85, 162, 77)}>Claimed</span>`;

/* ---------- Shortcut to big money! ---------- */

/** a mission (Figma "Shortcut/Mission": Pay, Mission, Button, Claimed): state is go (Go!), claim (Claim!) or claimed */
export const Mission = ({ pay = "1,000", mission = "Win 1 regular level", state = "go", still = false, onPress = noop }) => html`<li class=${"bo-mission " + state}>
  <span class="f bo-panel" style=${at(0, 0, 190, 140)}></span>
  <img class="f" style=${at(68, 10, 54, 64)} src=${COIN} alt="" />
  <span class="t c bold" style=${at(0, 74, 190, 53, 42)}>${pay}</span>
  <span class="f bo-says" style=${at(224, 0, 470, 140)}>${mission}</span>
  ${state === "claimed" ? html`<span class="f bo-veil" style=${at(0, 0, 964, 140)}></span><span class="t c bold bo-green" style=${at(700, 44, 240, 53, 42)}>Claimed!</span>`
    : html`<button class=${`f ob-btn ${state}` + (state === "claim" && !still ? " mo-highlight" : "")} style=${at(713, 20, 227, 102)} disabled=${still}
        aria-label=${`${state === "claim" ? "Claim" : "Go"}: ${mission}`} onClick=${press(onPress)}><span>${state === "claim" ? "Claim!" : "Go!"}</span></button>`}
</li>`;

/** the card (Figma "Shortcut/Card", State = Closed or Open): its head opens and closes it; the bar fills a third a mission claimed */
export function ShortcutCard({ open = false, time = "3d 8h 48m", missions = ["claimed", "claim", "go"], payOf = (i) => MISSIONS[i].pay, onToggle = noop, onMission = noop }) {
  const done = missions.filter((m) => m === "claimed").length, track = useUp(done);
  return html`<div class=${"bo-card" + (open ? " open" : "")}>
    <button class="hm-btn bo-head" aria-expanded=${open ? "true" : "false"} aria-label=${`Shortcut to big money! ${done} of ${missions.length} missions claimed`} onClick=${press(onToggle)}>
      <span class="f bo-crop" style=${at(0, 0, 390, 335)}><img class="f" style=${at(10, -6, 351, 342)} src="assets/home-current/card-fox.webp" alt="" /></span>
      <span class="f bo-time" style=${at(540, 22, 303, 52)}></span>
      <${ClockIcon} cls="f bo-yellow" style=${at(541, 23, 50, 50)} />
      <span class="t c bold bo-yellow" style=${at(596, 25, 236, 45, 36)}>${time}</span>
      <span class="t c xp-title white" style=${at(396, 80, 626, 82, 52)}>Shortcut to big money!</span>
      <span class="t c bo-gold" style=${at(396, 160, 626, 53, 42)}>Maximize your earnings 😎</span>
      ${[544, 705, 719, 857, 871, 885].map((x) => html`<img class="f" style=${at(x, 224, 36, 42)} src=${COIN} alt="" />`)}
      <span class="f bo-track" style=${at(391, 276, 510, 26)} ref=${track}><i style=${`width:${(done / missions.length) * 100}%`}></i></span>
      <svg class="f bo-arrow" style=${at(944, 258, 48, 42)} viewBox="0 0 48 42" aria-hidden="true"><path d="M24 42L48 0H0Z" /></svg>
    </button>
    <ul class="bo-missions" inert=${!open}>${missions.map((m, i) => html`<${Mission} key=${i} pay=${fmt.coins(payOf(i))} mission=${MISSIONS[i].text} state=${m} still=${!open} onPress=${() => onMission(i, m)} />`)}</ul>
  </div>`;
}

/** the card on the Home, live */
export function Shortcut() {
  useStore(bonuses);
  const s = bonuses.state;
  return html`<${ShortcutCard} open=${s.open} missions=${s.missions} payOf=${(i) => bonuses.payOf(i)} onToggle=${() => bonuses.toggle()}
    onMission=${(i, m) => (m === "go" ? bonuses.play(i) : bonuses.openMission(i))} />`;
}

/** the card of Congrats (Figma "Shortcut/Popup card"): the heap of coins on it */
export const ShortcutPopupCard = ({ x = 0, y = 0, heapRef }) => html`<span class="f bo-pcard" style=${at(x, y, 956, 1406)}>
  <img class="f xp-pop-in" style=${at(-44, 254, 1062, 708) + ";object-fit:contain"} src=${A("coins.webp")} alt="" ref=${heapRef} />
</span>`;

export function MissionPopup({ pay = 1000, live = true, heapRef, onDouble = noop, onClaim = noop }) {
  const n = useCount(live ? pay : 0, { ms: 800, from: 0, delay: 350 });
  return html`<${ShortcutPopupCard} x=${62} y=${687} heapRef=${heapRef} />
  ${live && html`<${Burst} x=${540} y=${1300} delay=${0.12} />`}
  <h2 class="t c trv-num xp-title" style=${at(62, 735, 956, 157, 100)}><${LetterWave} text="Congrats!" from="middle" /></h2>
  <p class="t c bold" style=${at(62, 900, 956, 66, 52)}>Mission complete!</p>
  <p class="t c trv-num xp-title" style=${at(62, 1640, 956, 157, 100)}>+${fmt.coins(n)}</p>
  <${Button} label="Get double" video y=${1832} off=${!live} onClick=${onDouble} />
  <${Link} label="Claim" y=${2140} off=${!live} onClick=${onClaim} />`;
}

/* ---------- Rate us ---------- */

const STAR = "M59.4 0L77.5 37.9L118.9 43.1L88.6 71.7L96.1 113L59.4 93.2L22.7 113L30.3 71.7L0 43.1L41.4 37.9Z";
const HEART = "M23.2 41.3L2.3 20.8C.4 18-.4 14.6.2 11.3C.7 8 2.5 4.9 5.1 2.9C7.7.8 11.1-.2 14.4 0C17.8.3 20.9 1.8 23.2 4.3C25.5 1.8 28.6.3 32 0C35.3-.2 38.7.8 41.3 2.9C44 4.9 45.7 8 46.2 11.3C46.8 14.6 46 18 44.2 20.8Z";
/** a star (Figma "Rate us/Star": On) */
export const Star = ({ on = false }) => html`<svg class=${"bo-star" + (on ? " on" : "")} viewBox="0 0 140 134" aria-hidden="true"><path transform="translate(10.6 9.3)" d=${STAR} /></svg>`;

/** the sheet (Figma "Rate us/Sheet", State = Stars or Thank you): the stars to tap, then, for four or five, the store */
export function RateSheet({ thanks = false, stars = 0, live = true, onRate = noop, onStore = noop, onClose = noop }) {
  const [near, setNear] = useState(0), lit = thanks ? Math.max(stars, 4) : stars || near;
  return html`<div class="bo-sheet" style=${`--sh:${thanks ? 1130 : 900}`}>
    <svg class="f bo-smile" style=${at(433, 80, 214, 214)} viewBox="0 0 214 214" aria-hidden="true">
      <circle cx="107" cy="107" r="95.9" /><path transform="translate(53.5 129.3)" d="M0 0H107C107 13 101.4 25.5 91.3 34.7C81.3 43.9 67.7 49 53.5 49C39.3 49 25.7 43.9 15.7 34.7C5.6 25.5 0 13 0 0Z" />
      <path transform="translate(50.4 63.5)" d=${HEART} /><path transform="translate(117.2 63.5)" d=${HEART} />
    </svg>
    <h2 class="t c bold bo-navy" style=${at(40, 340, 1000, 76, 60)}>${thanks ? "Thank you!" : "Are you enjoying this app?"}</h2>
    <p class="t c bo-grey" style=${at(90, 436, 900, 53, 42)}>${thanks ? "Would you tell others in the store?" : "Your opinion matters to us!"}</p>
    ${[1, 2, 3, 4, 5].map((n) => html`<button class="f hm-btn" style=${at(110 + 180 * (n - 1), 540, 140, 134)} disabled=${thanks || !live || !!stars} aria-label=${`${n} star${n > 1 ? "s" : ""}`}
      onPointerEnter=${(e) => e.pointerType === "mouse" && setNear(n)} onPointerLeave=${() => setNear(0)} onClick=${press(() => onRate(n))}><${Star} on=${n <= lit} /></button>`)}
    ${thanks && html`<${Button} label="Rate in the store" tone="go" y=${740} off=${!live} onClick=${onStore} />`}
    <button class="t c bold hm-btn bo-cancel" style=${at(390, thanks ? 961 : 741, 300, 78, 48)} disabled=${!live} onClick=${press(onClose)}>${thanks ? "Not now" : "Cancel"}</button>
  </div>`;
}

/* ---------- the layer ---------- */

/** what is up, over every screen (main.js), and the line over it while a video or a game plays. Leaving the screen puts it away */
export function BonusesLayer({ nav }) {
  useStore(bonuses);
  const s = bonuses.state, p = s.popup, path = nav.path, heap = useRef(null), pill = useRef(null), was = useRef(path);
  useEffect(() => nav.subscribe(() => { if (nav.path !== was.current) { was.current = nav.path; bonuses.close(); } }), []);
  const close = () => bonuses.close(), fly = (ref) => () => flyTo(rectOf(ref.current), '.layer.on [data-fly="balance"]', 12);
  const besty = () => { toast("Tell Besty what we can do better"); nav.go("/profile/chat"); };
  const kinds = { start: "2X Coins", active: "2X Coins", earned: "2X Coins" };
  return html`
    <${PopupStage} value=${kinds[p] && { state: p, earned: s.earned, until: s.until }} label="2X Coins" pad=${160} onClose=${close}>${(v, on) => html`<${DoublePopup} key=${v.state} state=${v.state} earned=${v.earned} live=${on && !s.wait}
      time=${v.state === "start" ? "24:00:00" : html`<${Countdown} at=${v.until} />`} onStart=${() => bonuses.startDouble()} onOk=${close} onSkip=${close} />`}<//>
    <${PopupStage} value=${p === "streak" && { on: true }} label="Bonus streak" pad=${160} tone="bo-blue" onClose=${close}>${(v, on) => html`<${StreakPopup} live=${on && !s.wait} payRef=${pill} onClaim=${() => bonuses.claimStreak(fly(pill))} onLater=${close} />`}<//>
    <${PopupStage} value=${p === "mission" && { pay: bonuses.payOf(s.mission) }} label="Mission complete" pad=${160} onClose=${close}>${(v, on) => html`<${MissionPopup} pay=${v.pay} live=${on && !s.wait} heapRef=${heap}
      onDouble=${() => bonuses.claimMission(true, fly(heap))} onClaim=${() => bonuses.claimMission(false, fly(heap))} />`}<//>
    <${PopupStage} value=${(p === "rate" || p === "thanks") && { thanks: p === "thanks" }} label="Rate us" sheet onClose=${close}>${(v, on) => html`<${RateSheet} thanks=${v.thanks} stars=${s.stars} live=${on} onRate=${(n) => bonuses.rate(n, besty)}
      onStore=${() => { close(); toast("The store's page opens here"); }} onClose=${close} />`}<//>
    ${s.wait && html`<div class="ob-layer xp-wait"><${WaitLine} line=${s.wait} /></div>`}`;
}

/** its groups in the debug dashboard: each state, the missions none, a few and all claimed */
export function bonusesFeature() {
  const HOME = ["/"];
  const groups = () => {
    const s = bonuses.state, n = s.missions.filter((m) => m === "claimed").length;
    debug.set("bonus-missions", { title: "Shortcut to big money!", scope: HOME, items: [["None done", 0], ["1 claimed", 1], ["All claimed", 3]].map(([label, k]) => ({ label, pick: s.open && n === k, run: () => bonuses.jumpMissions(k) })) });
    debug.set("bonus-double", { title: "2X Coins", scope: HOME, items: [
      { label: "Not started", run: () => bonuses.stopDouble() }, { label: "Just started", run: () => bonuses.jumpDouble(0) }, { label: "50,000 earned", run: () => bonuses.jumpDouble(50000) }] });
    debug.set("bonus-streak", { title: "Bonus streak", scope: HOME, items: [{ label: "Day 2 to claim", run: () => bonuses.jumpStreak() }] });
    debug.set("bonus-rate", { title: "Rate us", scope: ["/profile"], items: [{ label: "Ask for stars", run: () => bonuses.openRate() }] });
  };
  groups();
  bonuses.subscribe(groups);
}
