/* The Treasure Trove's popups and its claim moment, over every screen (the layer #overlay holds: main.js), drawn from the event's state
   (core/trove.js; the page is screens/trove.js). Figma, page "Home · Components and screen": the popups are screens, not a component,
   the frames Trove 1 (Intro), 6 (More), 7 (In), 9 (Going), 10 (Won), 12 and 13 (Missed), each Onboarding/Dim (1074 x 2394) over the
   Home or the Trove page and on it the popup's parts, placed, as instances: Trove/Popup card at 687, the event's top on it (Top:
   Trove/Header, the page's, with what that popup needs of it), Trove/To win, Trove/Qualification, Trove/Share block, Trove/Prize,
   Trove/Bell and its button (Onboarding/Button, Size = Popup, the onboarding's .ob-btn). TrovePopup's layout is which of them:
       Intro, the first time the player taps the event's banner on the Home or its card on Events, before its page: the forest, the fox
         with his sack, Before timer runs out and the timer (Trove/Title, Show = Timer), the emerald bar at 0, To win $4,000 you need to
         qualify! (Trove/To win) and "Start collecting Emeralds"; Go to Event opens the page, Close x under the card or a tap beside it
         leaves the player where they were.
       More (Get More!), once, back on the Home from the page before 2000: the forest with the emerald pile, Before timer runs out and
         the timer, the bar, To win $4,000 you need to qualify! and how many are needed, on the plain card (its forest picture would show
         its ground under the header); Keep Playing opens the page.
       In (You're in!), on the page at 2000: the fox with his sack and "the more you collect the larger your share" on the forest, Grow
         your share and the share at the header's foot, To win $4,000 keep growing your share, Qualification Passed with its check mark;
         Go to the event puts it away, on the page (over the Home, where the debug menu's Qualified starts, it opens the page).
       Going (Keep Going!), on the Home after 2000: the header with "Grow your share" and the share at its foot, the share block (the
         designer's block: all players' emeralds and the player's), centred on the card; Keep Playing
         opens the page.
       Missed (Oh, no!), when the event ends short of 2000: the sad fox, Qualification Missed, Okay!; with notifications off (bell,
         Trove 13) the button is Notify me! with the bell on it, which rings.
       Won (You won!), when it ends past 2000: the title on the card's top in green/450 (its foot a hill), Trove/Prize, the share block,
         Claim!. It celebrates as it comes in: the title's letters hop (Letter wave), a Reward burst lights up behind the sack as it pops
         in, the prize counts up from $0.00 and its plaque lands (Land), the sack floats (Bob), and then Claim! breathes gold (Highlight);
         confetti showers from the top of the screen over it all (Confetti), once.
     Trove/To win: To win $4,000 and a line under it (Line), the big yellow Baloo, centred on the card; on the intro, Get More! and
       You're in!.
     Trove/Popup card (Forest): teal/600, rounded 70; with Forest the forest picture over its top and its hill, turned over, fading into it.
     Trove/Prize: the sack of money tipped in its frame, the prize on a plaque under it and the glows over it (the Reward burst's
       sparks, lighting by turns); on You won! and on Trove/Claim, in the same place, so it stays put when Claim! is pressed.
     Trove/Bell: the bell with its red dot (vectors in palette colours), on Notify me!; it rings every few seconds (trove.css).
     Trove/Claim: Claim! leaves the prize over the Home and the money flies from the sack to Cash out (the cash-out's wallet gets it:
       core/cashout.js), the top strip lit over the dim.

   Each part is drawn in Figma pixels of the popup (1074 wide; --u in trove.css's .tpx), the card's top as 0 (Figma y 687). Trove/Header,
   Trove/Share block and Trove/Qualification are the page's (screens/trove.js); the emeralds sparkle (ui/sparkle.js). The Storybook shows
   the components with the same functions: PopupCard, ToWin, TrovePrize, Bell and TroveClaim; the popups play in the app. */
import { html, useState, useEffect, useRef, useLayoutEffect } from "../../vendor/htm-preact.js";
import { trove, GOAL, countOf, totalOf, prizeOf, shareOf, cents as centsOf } from "../core/trove.js";
import { useStore } from "../core/store.js";
import { cashout } from "../core/cashout.js";
import { fmt } from "../core/format.js";
import { reducedMotion } from "../core/platform.js";
import { Countdown, useRemaining, words } from "../core/clock.js";
import { press, Fragment, useCount } from "../ui/kit.js";
import { play, Burst, LetterWave, Confetti } from "../ui/motion.js";
import { EmeraldBar } from "../ui/emerald-bar.js";
import { TroveTitle } from "../ui/trove-title.js";
import { Sparkles, GLINTS } from "../ui/sparkle.js";
import { at } from "../ui/onboarding-parts.js";
import { useShown } from "../ui/popup-stage.js";
import { flyTo, rectOf, BILLS } from "../ui/fly.js";
import { Header, ShareBlock, Qualification, HILLS } from "./trove.js";

const A = (f) => "assets/trove/" + f;
const noop = () => {};

/** the popup's card (Figma "Trove/Popup card", 956 x 1406): teal/600; with forest, the forest picture over its top (956 x 871) and its
    hill, Trove/Header's turned over, from green/450 where the picture ends (744) to the card's teal/600 (1000). h: its height, taller
    at its foot where a popup needs it (You won!, 1472: WON_TALLER) */
export const PopupCard = ({ forest = true, x = 59, y = 0, h = 1406 }) => html`<span class="f tp-card" style=${at(x, y, 956, h)}>
  ${forest && html`<${Fragment}>
    <img class="f" style=${at(0, 0, 956, 871)} src=${A("popup-forest.webp")} alt="" />
    <svg class="f tp-hill" style=${at(0, 0, 956, 1406)} viewBox="0 0 956 1406" aria-hidden="true">
      <defs><linearGradient id="tp-hill" x1="540" y1="255.764" x2="540" y2="0" gradientUnits="userSpaceOnUse"><stop class="s0" /><stop class="s1" offset="1" /></linearGradient></defs>
      <path transform="matrix(-1 0 0 -1 995 999.76)" fill="url(#tp-hill)" d=${HILLS} />
    </svg>
  </${Fragment}>`}
</span>`;

// the event's top on the card (Figma "Top", 956 x 646 at the card's top, its corners the card's): Trove/Header, 62 to the left of it so
// the card shows its middle, and what the popup puts over it (children)
const Top = ({ children, ...header }) => html`<span class="f tp-top" style=${at(59, 0, 956, 646)}>
  <${Header} alive=${false} ...${header} />
  ${children}
</span>`;

// the glows over the prize (Figma's Sparks, a picture of glowing dots): the Reward burst's sparks, each where a dot is (x, y and its size,
// in the prize's Figma pixels), lighting and fading over and over, one after another, as fireflies would
const GLOWS = [[436, 48, 8], [440, 132, 8], [246, 150, 8], [542, 247, 15], [351, 246, 10], [678, 262, 8], [185, 348, 10], [704, 402, 15],
  [545, 409, 8], [140, 424, 14], [222, 464, 15], [582, 458, 8], [597, 492, 8], [463, 545, 8], [385, 576, 12]];

/** the prize (Figma "Trove/Prize", 826 x 751; Prize): the sack of money tipped in its frame (Pot, 376 x 467, where the claimed money flies
    from: potRef), the plaque with the prize (teal/700 rimmed in yellow/200, the amount Baloo 100 in the big yellow numbers, at least 560
    wide) and the glows over them (Figma's Sparks: the Reward burst's sparks, lighting and fading by turns); x, y where it sits.
    celebrate (You won!): it shows with its moment, once it is in place (live: the popup has come in): a Reward burst behind the sack
    as it pops in, the prize counting up from $0.00, the plaque landing on it (Land), then the sack floating (Bob); onSettled once it has
    landed (its button then calls for the tap). The Claim shows it as it is, the money flying from the sack. With reduced motion nothing
    moves: the prize is there and it is settled */
export function TrovePrize({ prize = "$0.56", x = 124, y = 40, potRef, celebrate = false, live = true, onSettled = noop }) {
  const to = parseFloat(String(prize).replace(/[^0-9.]/g, "")), counts = celebrate && to > 0;
  // once in, it has started: it does not count back as the popup goes
  const started = useRef(false);
  if (live) started.current = true;
  const go = started.current, n = useCount(counts && go ? to : 0, { ms: 900, from: 0, delay: 500 }), there = !counts || n === to, plaque = useRef(null);
  useEffect(() => { if (counts && there) play(plaque.current, "land").then(() => onSettled()); }, [counts && there]);
  return html`<span class="f tp-prize-art" style=${at(x, y, 826, 751)}>
    ${celebrate && go && html`<${Burst} x=${413} y=${367} delay=${0.12} />`}
    <span class=${"f tp-sack" + (celebrate ? " mo-bob" : "")} style=${at(225, 134, 376, 467)}>
      <span class="f tp-pot" style=${at(0, 0, 376, 467)} ref=${potRef}><img class="f" style=${at(69.4, -21, 371, 461)} src=${A("sack.webp")} alt="A sack of money" /></span>
    </span>
    <span class="tp-plaque" style=${at(0, 490, null, 190)}><span class="trv-num mo-here" ref=${plaque}>${counts ? fmt.cash(n) : prize}</span></span>
    <span class="tp-glows" aria-hidden="true">${GLOWS.map(([gx, gy, d], i) => html`<i class="mo-fx mo-spark tp-glow"
      style=${`--d:${d};left:calc(${gx} * var(--u));top:calc(${gy} * var(--u));--t:${(2.4 + ((i * 0.37) % 1.3)).toFixed(2)}s;--dl:${((i * 0.61) % 3).toFixed(2)}s`}></i>`)}</span>
  </span>`;
}

// You won's head (Figma "Ribbon" > "Mask group"): the card's top in green/450, its foot the card's hill turned over (Figma "bg", the hill
// of Trove/Popup card mirrored), inside the card's rounded corners; the title is on it
const HILL = "M0 235.501C0 235.501 52.5 253.001 170.5 255.501C288.5 258.001 438 242.001 469 235.501C500 229.001 659.5 210.001 833 209.001C1006.5 208.001 1080 235.501 1080 235.501L1080 0H0Z";
const WonHead = () => html`<svg class="f tp-head" style=${at(59, 0, 956, 260)} viewBox="59 0 956 260" aria-hidden="true">
  <defs><clipPath id="tp-head-card"><rect x="59" width="956" height="1406" rx="70" /></clipPath></defs>
  <g clip-path="url(#tp-head-card)"><path transform="matrix(-1 0 0 1 1060 -11)" d=${HILL} /></g>
</svg>`;

/** the bell (Figma "Trove/Bell", 130 x 130): white, with the red dot (red/500) in its notch; it rings every few seconds, the clapper a
    little after it (trove.css: none with reduced motion). x, y where it sits */
export const Bell = ({ x = 0, y = 0 }) => html`<svg class="f tp-bell" style=${at(x, y, 130, 130)} viewBox="0 0 130 130" aria-hidden="true">
  <g class="swing">
    <path class="clap" d="M48.75 92.0835C48.75 94.2175 49.1703 96.3306 49.987 98.3021C50.8036 100.274 52.0006 102.065 53.5095 103.574C55.0185 105.083 56.8099 106.28 58.7814 107.097C60.7529 107.913 62.866 108.333 65 108.333C67.134 108.333 69.2471 107.913 71.2186 107.097C73.1901 106.28 74.9815 105.083 76.4905 103.574C77.9994 102.065 79.1964 100.274 80.013 98.3021C80.8297 96.3306 81.25 94.2175 81.25 92.0835L65 92.0835H48.75Z" />
    <path class="body" d="M64.999 16.25C70.5682 16.25 73.3531 16.2503 75.7285 16.7432C77.2185 17.0523 78.6574 17.5023 80.0322 18.0762C76.7935 21.9938 74.8477 27.02 74.8477 32.5C74.8478 44.6418 84.4013 54.5512 96.4014 55.124L96.7422 58.1836C97.1183 61.5688 97.3063 63.2616 97.8447 64.8633C97.8488 64.8753 97.8524 64.8874 97.8564 64.8994C98.3988 66.4998 99.2759 67.9601 101.028 70.8809L110.17 86.1172C111.757 88.7621 112.55 90.0848 111.984 91.084C111.419 92.0832 109.876 92.083 106.791 92.083H23.207C20.1223 92.083 18.5794 92.0832 18.0137 91.084C17.4482 90.0848 18.2421 88.7621 19.8291 86.1172L28.9707 70.8809C30.7231 67.9603 31.5992 66.4998 32.1416 64.8994C32.1457 64.8873 32.1502 64.8754 32.1543 64.8633C32.6928 63.2616 32.8807 61.5688 33.2568 58.1836L34.9248 43.168C35.5398 37.633 35.8475 34.8651 36.5996 32.5586C39.2276 24.4997 45.9698 18.4652 54.2695 16.7432C56.645 16.2503 59.4299 16.25 64.999 16.25ZM85.25 21.0879C89.0048 23.9493 91.8848 27.917 93.3984 32.5586C94.1506 34.8651 94.4582 37.6329 95.0732 43.168L95.7373 49.1494C87.3191 48.2689 80.757 41.1513 80.7568 32.5C80.7569 28.0898 82.4629 24.0782 85.25 21.0879Z" />
    <circle class="dot" cx="97.4993" cy="32.4998" r="15.7576" />
  </g>
</svg>`;

/** To win $4,000 and a line under it (Figma "Trove/To win", 956 x 217: Amount, Line), the big yellow Baloo with its navy outline
    (.trv-num), centred on the card: "you need to qualify!" on the intro and Get More!, "keep growing your share" on You're in!; x, y
    where it sits */
export const ToWin = ({ amount = "$4,000", line = "you need to qualify!", x = 59, y = 0 }) => html`<p class="f tp-win" style=${at(x, y, 956, 217)} aria-label=${`To win ${amount}, ${line}`}>
  <span class="t trv-num" style=${at(194, 31, null, null, 60)} aria-hidden="true">To win</span>
  <span class="t c trv-num" style=${at(440, 0, 323, null, 100)} aria-hidden="true">${amount}</span>
  <span class="t c trv-num" style=${at(0, 123, 956, null, 60)} aria-hidden="true">${line}</span>
</p>`;

// what each layout's button says (Figma: the Button instance's Label), and its colour (Tone: claim green, go blue)
const BUTTON = { intro: "Go to Event", more: "Keep Playing", in: "Go to the event", going: "Keep Playing", missed: "Okay!", won: "Claim!" };
const LEAVE = "Join early in the next event so you have more chances to get your prize";
// You won!'s card is 66 taller than the others at its foot (1472), for the Share block's two-line pill under the prize: Claim! is 66 lower
export const WON_TALLER = 66;

/** a popup (Figma: the frames Trove 1, 6, 7, 9, 10, 12, 13): layout is intro, more, in, going, missed or won, with:
      text                      Get More's words ("You need 750 emeralds to qualify")
      bell                      Oh no with notifications off: Notify me! with the bell (Trove 13)
      count, done               the emerald bar's count and how full it is (the intro, Get More)
      cents, more               the share at the header's foot (You're in, Keep Going)
      all, mine                 the share block's (Keep Going, You won)       prize: Trove/Prize's (You won)
      time, ends                the timer of the event's title: words or a countdown, and the time left in words for a screen reader
      button                    the button's words, when not the layout's own
    off: the button does nothing (it is on its way in or out); onButton: what it does; onClose: Close x, under the intro's card. Drawn
    from its card's top. */
export function TrovePopup({ layout = "more", text = "You need 750 emeralds to qualify", bell = false, count = "1250 /  2000", done = 1250 / GOAL,
  cents = "$0.02", more = "76338", all = "22,000,000", mine = "3,080", prize = "$0.56", time = "04:15:25", ends = "", button,
  off = false, onButton = noop, onClose = noop }) {
  const notify = layout === "missed" && bell, won = layout === "won";
  const label = button || (notify ? "Notify me!" : BUTTON[layout] || BUTTON.more);
  // You won!'s Claim! calls for the tap (Highlight) once the prize has counted up and landed
  const [settled, setSettled] = useState(reducedMotion());
  useEffect(() => setSettled(reducedMotion()), [layout]);
  return html`<div class=${"tp-card-area " + layout}>
    <${PopupCard} forest=${layout === "won"} h=${layout === "won" ? 1406 + WON_TALLER : 1406} />
    ${layout === "intro" && html`<${Fragment}>
      <${Top} foot=${null} title=${false}>
        <${TroveTitle} show="Timer" x=${58} y=${204} time=${time} ends=${ends} />
        <${EmeraldBar} x=${235} y=${540} count=${count} done=${done} />
      </${Top}>
      <${ToWin} y=${722} />
      <p class="t c" style=${at(129, 1030, 817, null, 48)}>Start collecting Emeralds</p>
    </${Fragment}>`}
    ${layout === "more" && html`<${Fragment}>
      <${Top} foot=${null} picture=${false} title=${false}>
        <img class="f" style=${at(325, 65, 661, 372)} src=${A("gem-pile.webp")} alt="" />
        <${Sparkles} x=${325} y=${65} w=${661} h=${372} at=${GLINTS.pile} period=${4.8} />
        <${TroveTitle} show="Timer" x=${58} y=${204} time=${time} ends=${ends} />
        <${EmeraldBar} x=${222} y=${545} count=${count} done=${done} />
      </${Top}>
      <${ToWin} y=${730} />
      <p class="t c" style=${at(163, 1043, 749, null, 48)}>${text}</p>
    </${Fragment}>`}
    ${layout === "in" && html`<${Fragment}>
      <${Top} foot="Share" title=${false} cents=${cents} more=${more}>
        <p class="t tp-words" style=${at(46, 198, 429, null, 48)}>the more you collect the larger your share</p>
      </${Top}>
      <${ToWin} y=${727} line="keep growing your share" />
      <${Qualification} status="passed" x=${259} y=${1011} />
    </${Fragment}>`}
    ${layout === "going" && html`<${Fragment}>
      <${Top} foot="Share" cents=${cents} more=${more} time=${time} ends=${ends} />
      <${ShareBlock} x=${111} y=${696} all=${all} mine=${mine} />
    </${Fragment}>`}
    ${layout === "missed" && html`<${Fragment}>
      <${Top} foot=${null} picture=${false} title=${false} />
      <img class="f tp-art" style=${at(324, 37, 420, 571)} src=${A("fox-sad.webp")} alt="A sad fox" />
      <${Qualification} status="missed" x=${263} y=${549} />
      <h2 class="t c tp-title" style=${at(59, 703, 956, null, 100)}>Oh, no!</h2>
      <p class="t c tp-text" style=${at(173, 871, 729, 180, 48)}>${LEAVE}</p>
    </${Fragment}>`}
    ${layout === "won" && html`<${Fragment}>
      <${TrovePrize} prize=${prize} celebrate live=${!off} onSettled=${() => setSettled(true)} />
      <${WonHead} />
      <h2 class="t c tp-title tp-won-title" style=${at(129, 39, 816, null, 100)}><${LetterWave} text="You won!" from="middle" step=${45} /></h2>
      <${ShareBlock} x=${111} y=${818} all=${all} mine=${mine} />
    </${Fragment}>`}
    <button class=${"f ob-btn tp-btn " + (layout === "missed" ? "go" : "claim") + (won && settled && !off ? " mo-highlight" : "")} style=${at(129, won ? 1145 + WON_TALLER : 1145, 817, 184)} disabled=${off} onClick=${press(onButton)}>
      <span>${label}</span>
      ${notify && html`<${Bell} x=${62} y=${27} />`}
    </button>
    ${layout === "intro" && html`<button class="t c tp-close" style=${at(456 - 24, 1505 - 9, 216, 78, 48)} disabled=${off} onClick=${press(onClose)}>Close x</button>`}
  </div>`;
}

/** the claim moment (Figma "Trove/Claim", 1074 x 2394 over the Home): Trove/Prize where You won! had it (Prize); the money flies from
    the sack to Cash out. Drawn, as the popup, from the card's top, placed as the popup's card is (k: smaller on a short screen). */
export const TroveClaim = ({ prize = "$0.56", potRef, k = 1 }) => html`<div class="tp-body tp-claim-art" style=${`--k:${k}`}>
  <${TrovePrize} prize=${prize} potRef=${potRef} />
</div>`;

/* ---------- the layer: what the event's state puts up ---------- */

// the card a little smaller on a short screen, so the whole of it fits (Figma's card is 1406 tall, its centre 193 under the screen's);
// below: how far what goes with it reaches under the card (the intro's Close x, 168; You won's taller card, 66, and the claim that
// follows it, so its prize stays where You won! had it), which has to fit too, 40 over the screen's foot;
// measured each time it is drawn (shown), and again when the window changes
function useFit(host, shown, below = 0) {
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const f = () => {
      const r = host.current && host.current.getBoundingClientRect();
      if (!r || !r.width) return;
      const h = r.height / (r.width / 1074);
      setK(Math.min(1, (h - 2 * 193 - 80) / 1406, below ? (h / 2 - 40) / (193 + 703 + below) : 1));
    };
    f(); addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, [shown, below]);
  return k;
}
const CLOSE_BELOW = 1505 - 9 + 78 - 1406;   // the intro's Close x: its foot under the card's

// what each popup shows, from the state (Figma's frames Trove 1, 6, 7, 9, 10, 12 and 13)
function propsOf(s, kind) {
  const bar = { count: countOf(s.mine), done: Math.min(1, s.mine / GOAL) };
  const block = () => ({ all: fmt.coins(totalOf(s)), mine: fmt.coins(s.mine) });
  switch (kind) {
    case "intro": return { layout: "intro", ...bar };
    case "more": return { layout: "more", ...bar, text: `You need ${Math.max(0, GOAL - s.mine)} emeralds to qualify` };
    case "in": { const [cents, more] = centsOf(shareOf(s)); return { layout: "in", cents, more }; }
    case "going": { const [cents, more] = centsOf(shareOf(s)); return { layout: "going", cents, more, ...block() }; }
    case "won": return { layout: "won", prize: fmt.cash(prizeOf(s)), ...block() };
    case "missed": return { layout: "missed" };
    case "notify": return { layout: "missed", bell: true };
  }
  return {};
}
const NAME = { intro: "The $4,000 Treasure Trove", more: "Get more emeralds", in: "You’re in!", going: "Keep going", missed: "Oh, no!", won: "You won!" };
// the popups a tap beside the card or Escape puts away (the Home's: the player stays there); Escape also takes You're in's way out
const AWAY = ["intro", "more", "going"];

/** the event's popups and claim, over every screen. nav: Go to Event and Keep Playing on the Home's popups open the Trove page */
export function TroveLayer({ nav }) {
  useStore(trove);
  const s = trove.state;
  return html`<${Fragment}>
    <${Popup} s=${s} nav=${nav} />
    <${Claim} s=${s} />
  </${Fragment}>`;
}

function Popup({ s, nav }) {
  const kind = s.on && s.popup;
  const { v, show, on } = useShown(kind && { kind, props: propsOf(s, kind) });
  const host = useRef(null), k = useFit(host, show, v && v.kind === "intro" ? CLOSE_BELOW : v && v.kind === "won" ? WON_TALLER : 0);
  const left = useRemaining("event", 60);
  // the dialog takes the focus when it opens (so Tab reaches its button and Escape works), without a ring on a button nobody chose
  useEffect(() => { if (on && host.current && document.hasFocus()) host.current.focus({ preventScroll: true }); }, [on]);
  useEffect(() => {
    if (!on) return;
    const esc = (e) => { if (e.key === "Escape" && [...AWAY, "in"].includes(trove.state.popup)) trove.close(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [on]);
  if (!show) return null;
  // to the event's page: from Events, its own (Back then goes to Events), else the Home's
  const toPage = () => { const p = (nav.route && nav.route.pattern) || ""; if (p !== "/trove" && p !== "/events/trove") nav.go(p.startsWith("/events") ? "/events/trove" : "/trove"); };
  const act = () => {
    const now = trove.state.popup;
    if (now === "won") trove.claim();
    else if (now === "notify") trove.notifyMe();
    else { trove.close(); if (AWAY.includes(now) || now === "in") toPage(); }   // You're in!'s Go to the event: to the page, if not on it
  };
  // a tap beside the card (on the dim, not the card) puts the Home's popups away
  const beside = (e) => {
    const t = e.target;
    if (on && AWAY.includes(trove.state.popup) && (t === host.current || t.classList.contains("tp-body") || t.classList.contains("tp-card-area"))) trove.close();
  };
  const p = v.props;
  return html`<div class=${"tp-pop" + (on ? " on" : "")} ref=${host} tabindex="-1" role="dialog" aria-modal="true" aria-label=${NAME[p.layout]} onClick=${beside}>
    <div class="tp-body" style=${`--k:${k}`}>
      <${TrovePopup} ...${p} time=${html`<${Countdown} id="event" />`} ends=${words(left)} off=${!on} onButton=${act} onClose=${() => trove.close()} />
    </div>
    ${p.layout === "won" && html`<${Confetti} delay=${0.3} />`}
  </div>`;
}

// Claim!: the prize over the Home, then the money flies from the sack to Cash out; the event is told when it has landed
function Claim({ s }) {
  const { v, show, on } = useShown(s.on && s.claim != null ? { prize: s.claim, run: s.run } : null);
  const pot = useRef(null), host = useRef(null), [hole, setHole] = useState(null);
  const k = useFit(host, show, WON_TALLER);
  useEffect(() => {
    if (!on) return;
    // the top strip stays lit over the dim, so the money is seen landing in Cash out
    const head = rectOf('.layer.on [data-home="head"]'), layer = pot.current && pot.current.closest(".tpx");
    if (head && layer) { const b = layer.getBoundingClientRect(); setHole({ x: head.x - b.left, y: head.y - b.top, w: head.w, h: head.h }); }
    let gone = false;
    const t = setTimeout(() => {
      const from = rectOf(pot.current), prize = v.prize;
      flyTo(from, '.layer.on [data-home="cash"]', 10, BILLS).then(() => {
        if (gone) return;
        cashout.credit(prize);
        setTimeout(() => { if (!gone) trove.claimed(); }, reducedMotion() ? 200 : 700);
      });
    }, reducedMotion() ? 200 : 900);
    return () => { gone = true; clearTimeout(t); };
  }, [on]);
  if (!show) return null;
  const dim = hole ? `--hx:${hole.x}px;--hy:${hole.y}px;--hw:${hole.w}px;--hh:${hole.h}px` : "";
  return html`<div class=${"tp-claim" + (on ? " on" : "") + (hole ? " holed" : "")} style=${dim} ref=${host} role="status" aria-label=${`${fmt.cash(v.prize)} added to your cash`}>
    <span class="tp-hole"></span>
    <${TroveClaim} prize=${fmt.cash(v.prize)} potRef=${pot} k=${k} />
  </div>`;
}
