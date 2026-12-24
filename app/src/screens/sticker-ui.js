/* The Sticker look (#/sticker): the Home, four popups (the daily gift, Bonus Tasks, Turn on alerts, Cash out) and the Treasure Trove
   (#/sticker/trove) with You're in!, in a style to try: a board of rounded tiles in flat colours, bold type and die-cut stickers with an ink
   outline, on our own fonts, coins and fox. It is not in Figma: it is a sketch in code beside today's app, reached from the debug
   menu and the website's Flows tab, and changes nothing of the app's own Home.

   Everything is drawn in code: the pictures in ui/sticker-art.js, the rest CSS (sticker.css). It is made to be light on a phone:
     - a picture is painted once, and then only moved (transform, opacity): no blur, no filter, no shadow that grows, no canvas, no video;
     - nothing runs by itself for long. A part moves when it is tapped, when it is won or when it first comes into sight (Tile), and then
       rests. Now and then something short happens by itself (useAlive; on the Home one thing at a time, useLinks), only while it is in
       sight and the page is in front: between them the phone draws nothing;
     - the event's time is counted in minutes.
   With reduced motion nothing moves.

   The Home's tiles answer each other. When it opens, one coin runs through it and every tile it comes to shows what was earned since last
   time (useRun): the dominoes fall and flick it out, a task ticks, the streak's flame flares, the target is hit and its bar fills, the fox
   changes it for a bill, the safe takes it, and Cash out goes up. After that a link of it happens now and then (useLinks), and a tap on a
   game pays into the target the same way. The board at the top says what just happened. The throws are ui/hop.js, a won pile's flight
   ui/fly.js, the moves the app's (motion.css). */
import { html, useState, useEffect, useRef } from "../../vendor/htm-preact.js";
import { press, useCount, afterSplash, BackIcon } from "../ui/kit.js";
import { Pic, Parts, src, cut, forest } from "../ui/sticker-art.js";
import { flyTo, rectOf } from "../ui/fly.js";
import { spot, hop, clear } from "../ui/hop.js";
import { Roll, Confetti } from "../ui/motion.js";
import { soon } from "../ui/toast.js";
import { useStore } from "../core/store.js";
import { useRemaining } from "../core/clock.js";
import { reducedMotion } from "../core/platform.js";
import { onTop } from "../core/nav.js";
import { fmt } from "../core/format.js";
import { debug } from "../core/debug.js";
import { MY_CODE } from "../core/referral.js";
import { sticker, TASKS, ALL_PAY, GIFT, ALERT_PAY, GAMES, GOAL, BOXES, PLACES, TARGET, PLAY_PAY, RUN, RUN_PAY, RUN_CASH } from "../core/sticker.js";

/* ---------- life that rests ---------- */

/** el is in sight: once for good (once), or as it comes and goes; f(true | false) */
function watch(el, f, once, at = .3) {
  const io = new IntersectionObserver((es) => { const on = es[es.length - 1].isIntersecting; if (on && once) io.disconnect(); if (on || !once) f(on); }, { threshold: at });
  io.observe(el);
  return () => io.disconnect();
}

/** el is on the screen in front, with no popup over it, and the page is the one being looked at */
const inFront = (el) => !document.hidden && !!el.closest(".layer.on:not(.under, .hide)") && (!sticker.state.popup || !!el.closest(".sk-pop"));

/** a short move now and then, only while the element is in sight (inFront too): f(el), first soon, then every few seconds */
function useAlive(ref, f, { first = 1200, every = [4500, 8000] } = {}) {
  useEffect(() => {
    if (reducedMotion()) return;
    let timer = 0;
    const next = (ms) => { timer = setTimeout(() => { if (inFront(ref.current)) f(ref.current); next(every[0] + Math.random() * (every[1] - every[0])); }, ms); };
    const off = watch(ref.current, (on) => { clearTimeout(timer); if (on) next(first); });
    return () => { clearTimeout(timer); off(); };
  }, []);
}

/** play a one-shot CSS move (a class) again from its start */
const again = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

/* ---------- pieces ---------- */

/** a tile of the board: its stickers (.hop) land the first time it is in sight. With onClick it is a button */
function Tile({ class: cls = "", onClick, label, sk, children, style }) {
  const el = useRef(null), [seen, see] = useState(false);
  useEffect(() => watch(el.current, () => see(true), true), []);
  const all = { ref: el, class: `sk-tile ${cls}${seen ? " in" : ""}`, "data-sk": sk, "aria-label": label, style };
  return onClick ? html`<button ...${all} onClick=${press(onClick)}>${children}</button>` : html`<section ...${all}>${children}</section>`;
}

/** a button like a key: flat, with a darker foot it is pressed down on. tone: gold (the one that matters: a claim, a collect), green (cash), violet (play), white, grey */
const Key = ({ tone = "green", class: cls = "", sk, off, onClick, children, ...rest }) => html`<button class=${`sk-key ${tone} ${cls}`} data-sk=${sk} disabled=${off} onClick=${onClick && press(onClick)} ...${rest}>${children}</button>`;

/** a key that fills up while it works, its words rolling on: state 0 (label), 1 (doing, for ms), 2 (done) */
const FillKey = ({ state, words, ms, tones = ["violet", "violet"], ...rest }) => html`<${Key} tone=${tones[state]} class=${"sk-fill" + (state === 1 ? " on" : "")} style=${`--ms:${ms}ms`} aria-busy=${state === 1} ...${rest}><i></i><${Roll} value=${words[state]} /><//>`;

/** a bar: its fill slides (at out of of), with what rides its tip */
const Bar = ({ at, of, w, h = 56, rider, children, class: cls = "" }) => {
  const k = Math.min(1, at / of);
  return html`<div class=${"sk-bar " + cls} style=${`--w:${w};--h:${h};--k:${k.toFixed(4)}`} role="progressbar" aria-valuemin="0" aria-valuemax=${of} aria-valuenow=${Math.min(at, of)}>
    <span class="tr"><i></i></span>${rider && html`<b class="rd">${rider}</b>`}${children && html`<span class="tx">${children}</span>`}</div>`;
};

const Chip = ({ tone = "white", children, class: cls = "" }) => html`<span class=${`sk-chip ${tone} ${cls}`}>${children}</span>`;
const Check = () => html`<svg class="sk-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>`;
const Coins = ({ n }) => html`<span class="sk-pay">${fmt.short(n)}<${Pic} n="coin" w=${46} look="flat" /></span>`;

/** the time left on the event as an airport board, in hours and minutes: the cards flap over when it comes into sight, then once a minute */
function Flaps({ class: cls = "" }) {
  const el = useRef(null), secs = useRemaining("event", 60), at = `${String(Math.floor(secs / 3600)).padStart(2, "0")}${String(Math.floor(secs / 60) % 60).padStart(2, "0")}`;
  const [seen, setSeen] = useState(reducedMotion());
  useEffect(() => watch(el.current, () => setSeen(true), true, .6), []);
  return html`<span ref=${el} class=${"sk-flaps " + cls} role="timer" aria-label=${`${+at.slice(0, 2)} hours ${+at.slice(2)} minutes left`}>
    ${[...at].map((ch, i) => html`<${Flap} ch=${seen ? ch : "0"} i=${i} />${i === 1 && html`<em>h</em>`}${i === 3 && html`<em>m</em>`}`)}</span>`;
}
function Flap({ ch, i }) {
  const was = useRef(ch), run = useRef(0);
  if (was.current !== ch) { run.current++; was.last = was.current; was.current = ch; }
  const old = was.last ?? ch;
  return html`<span class="fl" key=${run.current} style=${`--i:${i}`} aria-hidden="true"><b class="up"><i>${ch}</i></b><b class="dn"><i>${old}</i></b>${run.current > 0 && html`<b class="up go"><i>${old}</i></b><b class="dn go"><i>${ch}</i></b>`}</span>`;
}

/** words on the airport board, n cards wide: the cards that change flutter through a few letters and stop one after the other */
const LETTERS = "ABCDEFGHIKLMNOPRSTUVWXYZ0123456789";
function Word({ text, n, class: cls = "" }) {
  const pad = Math.floor((n - text.length) / 2), want = (" ".repeat(pad) + text).padEnd(n), [shown, show] = useState(reducedMotion() ? want : " ".repeat(n));
  useEffect(() => {
    if (reducedMotion()) { show(want); return; }
    let k = 0;
    const t = setInterval(() => {
      k++;
      show((now) => [...want].map((ch, i) => k > 2 + i * .8 || now[i] === ch ? ch : LETTERS[(k * 11 + i * 7) % LETTERS.length]).join(""));
      if (k > 2 + n * .8) clearInterval(t);
    }, 70);
    return () => clearInterval(t);
  }, [want]);
  return html`<span class=${"sk-word " + cls} aria-hidden="true">${[...shown].map((ch, i) => html`<${Flap} ch=${ch} i=${0} />`)}</span>`;
}
/** the ink board: the time the event has left, or for a moment what was just won */
function Board({ say }) {
  const secs = useRemaining("event", 60), two = (x) => String(x).padStart(2, "0"), h = Math.floor(secs / 3600), m = Math.floor(secs / 60) % 60;
  return html`<span class="sk-says" role="status" aria-label=${say ? `${say.small}: ${say.big}` : `The event ends in ${h} hours ${m} minutes`}><${Word} text=${say ? say.small : "$4,000 ENDS IN"} n=${14} class="sm" /><${Word} text=${say ? say.big : `${two(h)}H ${two(m)}M`} n=${7} /></span>`;
}

/** the fox hugging his sack. Between moves he rests, smiling; a move is one short piece of acting (sticker.css, fx-*), every part with its own
    timing: hello (a little hop, a wave, he says it and laughs with his eyes shut, his hat and tail catch up), look (he glances at the money, then
    back at you, pleased) and breathe (a breath and a blink). Two rigs, one over the other: all the white edges, then all the ink, moving
    together, so no edge shows between two parts. With tap, a tap on him is another hello; led, he moves only when he is told to (the Home) */
const ACTS = ["hello", "breathe", "look", "breathe", "look", "breathe"];
function Fox({ w, class: cls = "", tap, led }) {
  const el = useRef(null), n = useRef(0);
  const act = (name = ACTS[n.current++ % ACTS.length]) => { const e = el.current; ACTS.forEach((a) => e.classList.remove("fx-" + a)); again(e, "fx-" + name); };
  useEffect(() => { el.current.act = act; }, []);
  useAlive(el, () => led || act(), { every: [6500, 9500] });
  const part = (look) => (name) => html`<${Pic} n=${name} look=${look} class=${name} style=${cut(name)} />`;
  const rig = (look) => { const p = part(look), ink = look === "ink"; return html`<span class="all">${p("fxTail")}<span class="arm">${p("fxPaw")}${p("fxArm")}</span>${p("fxBody")}
    <span class="head">${p("fxEarL")}${p("fxEarR")}${p("fxFace")}${ink && html`<span class="eyes">${p("fxWhites")}${p("fxIris")}${p("fxLids")}</span>${["fxShut", "fxHappy", "fxBrows", "fxSmile", "fxLaugh"].map(p)}`}${p("fxHat")}</span></span>`; };
  return html`<span ref=${el} data-at="fox" class=${"sk-fox " + cls} style=${`--fw:${w}`} onClick=${tap && press(() => { if (!reducedMotion()) act("hello"); })}>${rig("edge")}${rig("ink")}${part("")("fxSack")}<span class="all">${part("ink")("fxHug")}</span></span>`;
}

function Bell({ w, look = "", led }) {
  const el = useRef(null);
  useEffect(() => { el.current.act = () => again(el.current, "ring"); }, []);
  useAlive(el, (e) => led || e.act(), { first: 500, every: [6000, 9000] });
  return html`<span ref=${el} data-at="bell" class="sk-bell"><${Pic} n="bell" w=${w} look=${look} /></span>`;
}

/* ---------- what was won, flying to its balance ---------- */
const pay = async (from, won) => {
  sticker.busy(true);
  const coins = !!won.coins, to = onTop(coins ? '[data-sk="coins"] .sk-pic' : '[data-sk="cash"]'), pic = src(coins ? "coin" : "bill", "flat");
  await flyTo(from, to, coins ? 10 : 6, coins ? pic : [pic], { onLand: (k) => { if (k !== 1) return; sticker.land(won); if (coins) again(onTop('[data-at="target"]'), "go"); } });
  sticker.busy(false);
};
/** the middle of the screen in front: where a popup's prize was as it goes */
const middle = () => { const r = rectOf(onTop(".sk")); return { x: r.x + r.w / 2, y: r.y + r.h * .46, w: 0, h: 0 }; };

/* ---------- the Home: what moves from tile to tile ---------- */

/** the Home's stage: its named parts (data-at), each with a short move of its own (its act, or its .go in sticker.css), and the throws
    between them, in a layer of the page. alive() false stops whatever is under way */
function stage(page, layer) {
  const q = (n) => page.querySelector(`[data-at="${n}"]`), u = () => page.clientWidth / 1080;
  const pic = { coin: [src("coin"), 104], bill: [src("bill"), 150], gem: [src("gem"), 104] };
  return {
    at: (n, dx, dy) => spot(page, q(n), dx, dy),
    act: (n, how) => { const e = q(n); if (e && !reducedMotion()) { if (e.act) e.act(how); else again(e, "go"); } },
    /** wholly in sight, between the top card and the tabs */
    sees: (...ns) => { const p = page.getBoundingClientRect(); return ns.every((n) => { const e = q(n), b = e && e.getBoundingClientRect(); return b && b.top >= p.top && b.bottom <= p.bottom - 210 * u(); }); },
    toss: (what, a, b, o = {}) => hop(layer, { src: pic[what][0], w: pic[what][1] * u(), a, b, dots: `var(--p-${what === "coin" ? "yellow-200" : "green-450"})`, ...(what === "bill" ? { turn: 180 } : {}), ...o }),
    clear: () => clear(layer),
  };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** the sack's mouth, on the fox */
const SACK = [-.24, .06];

/** when the Home opens (or starts again): the coin's run through the tiles. A popup, another page, a hidden tab or a
    game that is tapped ends it, everything earned */
function useRun(page, layer) {
  useEffect(() => {
    if (sticker.state.met >= RUN) return;
    if (reducedMotion()) { sticker.meet(RUN); return; }
    let live = true;
    const on = stage(page.current, layer.current), ok = (x = true) => { if (!live || !x || sticker.state.met >= RUN || !inFront(page.current)) throw 0; };
    const step = async (n, what, a, to, o) => { ok(await on.toss(what, a, to, o)); sticker.meet(n); };
    (async () => {
      await afterSplash(); await wait(600); ok(); sticker.tell("WELCOME BACK", "HELLO", 1900); on.act("bell");
      await wait(900); ok(); on.act("domino");
      await wait(560); ok();
      await step(1, "coin", on.at("domino", .36, -.1), on.at("task2"), { from: .3 }); on.act("task2");
      await step(2, "coin", on.at("task2"), on.at("flame")); on.act("flame");
      await step(3, "coin", on.at("flame"), on.at("target")); on.act("target"); sticker.tell("GAME COINS", "+" + fmt.coins(RUN_PAY));
      await step(4, "coin", on.at("target"), on.at("fox", ...SACK), { to: .3 }); on.act("fox", "hello");
      await wait(620); ok();
      setTimeout(() => { if (live) on.act("safe"); }, 420);
      await step(5, "bill", on.at("fox", ...SACK), on.at("safe", 0, .08), { from: .3, to: .35, turn: 14, up: 370 * page.current.clientWidth / 1080, ms: 860 });   // over his hat
      await wait(260); ok();
      await step(6, "bill", on.at("safe", 0, .08), on.at("cash"), { from: .35, turn: -14 }); on.act("cash"); sticker.tell("CASH REWARD", "+" + fmt.cash(RUN_CASH));
    })().catch(() => { if (live && sticker.state.met < RUN) { on.clear(); sticker.meet(RUN); } });
    return () => { live = false; on.clear(); };
  }, [sticker.state.run]);
}

/** after the run, one thing at a time and a rest after each: a link of the run, a game's scene, the fox or the bell; the next one whose tiles
    are all in sight. [its tiles, what happens, how long it goes on after]. What the tiles show does not change: nothing was won */
const LINKS = [
  [["coins", "ring", "cash"], async (on) => { on.act("coins"); if (!await on.toss("coin", on.at("coins"), on.at("ring"), { to: .4, up: 0 })) return; on.act("ring"); await wait(420); if (await on.toss("bill", on.at("ring"), on.at("cash"), { from: .3, to: .5, up: 0, turn: 8 })) on.act("cash"); }, 400],
  [["fox"], async (on) => on.act("fox", "look"), 3000],
  [["dice"], async (on) => on.act("dice"), 1100],
  [["bell"], async (on) => on.act("bell"), 2600],
  [["blocks"], async (on) => on.act("blocks"), 900],
  [["fox", "target"], async (on) => { if (await on.toss("coin", on.at("fox", ...SACK), on.at("target"), { from: .3 })) on.act("target"); }, 700],
  [["tubes"], async (on) => on.act("tubes"), 2000],
  [["domino", "flame"], async (on) => { on.act("domino"); await wait(560); if (await on.toss("coin", on.at("domino", .36, -.1), on.at("flame"), { from: .3, to: .5 })) on.act("flame"); }, 1000],
  [["fox"], async (on) => on.act("fox", "breathe"), 2800],
  [["safe"], async (on) => on.act("safe"), 1500],
];
function useLinks(page, layer) {
  useEffect(() => {
    if (reducedMotion()) return;
    const on = stage(page.current, layer.current);
    let timer = 0, n = 0, live = true, rested = false;
    const next = (after = 0) => { timer = setTimeout(async () => {
      const s = sticker.state, ran = rested;
      let tail = 0;
      rested = s.met >= RUN;   // a whole rest after the run before the first
      if (ran && rested && !s.busy && inFront(page.current)) for (let i = 0; i < LINKS.length; i++) { const [tiles, go, ms] = LINKS[(n + i) % LINKS.length]; if (on.sees(...tiles)) { n += i + 1; tail = ms; await go(on); break; } }
      if (live) next(tail);
    }, after + 3800 + Math.random() * 2000); };
    next();
    return () => { live = false; clearTimeout(timer); on.clear(); };
  }, []);
}

/* ---------- the Home ---------- */

function TopCard() {
  const s = sticker.state, all = s.met >= RUN, coins = useCount(s.coins - (s.met < 3 ? RUN_PAY : 0), { ms: 900, run: s.run }), cash = useCount(Math.max(0, s.cash - (all ? 0 : RUN_CASH)), { ms: 700, run: s.run });
  return html`<div class="sk-top">
    <span class="co" data-sk="coins"><span data-at="coins" class="nod"><${Pic} n="coin" w=${104} /></span><span><b>${fmt.coins(coins)}</b><small>Game coins</small></span></span>
    <span class="cv" data-at="ring" aria-label="Converts in 2 hours 25 minutes"><svg viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="57" /><circle cx="66" cy="66" r="57" pathLength="100" stroke-dasharray="62 100" /></svg><b>2h 25</b></span>
    <span data-at="cash" class="nod"><${Key} class="cash" sk="cash" onClick=${() => sticker.open("cash")}><b>${fmt.cash(cash)}</b><small>Cash out</small><//></span>
  </div>`;
}

const DAYS = [null, null, "bill", "coin", "coin", "coin", "bill"];
function Streak({ s }) {
  return html`<${Tile} class="streak w6">
    <span class="fire hop"><span data-at="flame" class="flare"><${Pic} n="flame" w=${128} /></span></span>
    <h2>Day ${s.day ? 2 : 1} streak</h2><p>Reach the target every day</p><${Chip} tone="gold">23h 45m<//>
    <ol>${DAYS.map((pic, i) => { const done = i === 0 ? s.met >= 2 : i === 1 && s.day; return html`<li class=${done ? "done" : i === 1 ? "now" : ""}>
      ${i === 1 && !s.day ? html`<${Key} tone="gold" class=${s.met >= RUN ? "mo-highlight" : ""} sk="claim" onClick=${() => sticker.open("day")}>Claim<//>`
        : html`<span class="day" key=${"d" + done}>${done ? html`<${Check} />` : html`<${Pic} n=${pic || "coin"} w=${pic === "bill" ? 88 : 68} look="flat" />`}</span>`}<small>${i + 1}</small></li>`; })}</ol>
  <//>`;
}

function Ticket() {
  const [copied, copy] = useState(0), el = useRef(null);
  const tap = () => { copy(2); again(el.current, "tug"); try { navigator.clipboard.writeText(MY_CODE).catch(() => {}); } catch (e) {} setTimeout(() => copy(0), 2200); };
  return html`<${Tile} class="ticket w6" sk="ticket"><span ref=${el} class="tk">
    <span class="hd"><h2>Invite a friend</h2><b>${"$20"}</b><p>Per friend, paid in cash as they play</p></span>
    <span class="st"><svg class="bars" viewBox="0 0 330 92" preserveAspectRatio="none" aria-hidden="true"><path d=${[0, 14, 22, 42, 56, 64, 84, 96, 104, 124, 138, 150, 158, 178, 192, 206, 214, 234, 246, 260, 268, 288, 302, 314, 324].map((x, i) => `M${x} 0h${[8, 4, 12, 5, 4, 14, 6, 4, 12, 8, 4][i % 11]}v92h-${[8, 4, 12, 5, 4, 14, 6, 4, 12, 8, 4][i % 11]}z`).join("")} /></svg>
      <${Key} tone="white" onClick=${tap}><${Roll} value=${copied ? "Copied" : MY_CODE} /><//></span></span>
    <${Pic} n="fox" w=${330} class="hop pal" />
  <//>`;
}

/* the games, each a small scene of its own: dominoes that fall, dice that roll, a row that clears (the rows change places), a tube that pours */
const Rows = () => {
  const el = useRef(null), [order, set] = useState([0, 1, 2]), [out, setOut] = useState(false);
  useEffect(() => { el.current.act = () => { setOut(true); setTimeout(() => { setOut(false); set((o) => [o[2], o[0], o[1]]); }, 320); }; }, []);
  return html`<span ref=${el} data-at="blocks" class="sc rows3">${[0, 1, 2].map((r) => { const y = order.indexOf(r); return html`<span key=${r} class=${"rw" + (out && y === 2 ? " out" : "") + (y === 0 ? " top" : "")} style=${`--y:${y}`}><${Pic} n=${"row" + r} look="flat" /></span>`; })}</span>`;
};
const SCENES = {
  domino: () => html`<span data-at="domino" class="sc bones">${["bone", "boneGold", "bone"].map((n, i) => html`<${Pic} n=${n} w=${84} style=${`--i:${i}`} />`)}</span>`,
  dice: () => html`<span data-at="dice" class="sc dies"><${Pic} n="die" w=${134} /><${Pic} n="dieGold" w=${134} /></span>`,
  blocks: Rows,
  tubes: () => html`<span data-at="tubes" class="sc tubes">${[0, 1, 2].map((i) => html`<${Pic} n=${"tube" + i} w=${84} />`)}<i></i></span>`,
};
const PLAY = { domino: ["Domino Legends", "w2"], dice: ["Yatzy", "w2"], blocks: ["Block Blitz", "w3"], tubes: ["Water Sort", "w3"] };
const Game = ({ id, play }) => html`<${Tile} class=${"game " + PLAY[id][1]} sk=${"play-" + id} onClick=${() => play(id)} label=${`Play ${PLAY[id][0]}`}><h3>${PLAY[id][0]}</h3><span class="hop"><${SCENES[id]} /></span>${PLAY[id][1] === "w3" && html`<${Coins} n=${PLAY_PAY} />`}<//>`;

const TABS = [["home", "Home"], ["cashout", "Cash out"], ["events", "Events"], ["leaders", "Leaders"], ["profile", "Profile"]];

function Tabs({ nav }) {
  const [on, setOn] = useState(0);
  const go = (i, id) => {
    if (id === "cashout") return sticker.open("cash");
    if (id === "events") { setOn(i); setTimeout(() => { nav.go("/sticker/trove"); setTimeout(() => setOn(0), 500); }, 240); return; }
    if (id === "home") { const p = onTop(".sk-page"); if (p) p.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }); return; }
    soon(TABS[i][1])();
  };
  return html`<nav class="sk-tabs" aria-label="Main" style=${`--on:${on}`}><i class="pill" aria-hidden="true"></i>
    ${TABS.map(([id, label], i) => html`<button class=${i === on ? "on" : ""} aria-current=${i === on ? "page" : null} aria-label=${label} onClick=${press(() => go(i, id))}>
      <i style=${`-webkit-mask-image:url(assets/home/tab-${id}.svg);mask-image:url(assets/home/tab-${id}.svg)`}></i><span>${label}</span></button>`)}</nav>`;
}

export function StickerHome({ nav }) {
  useStore(sticker);
  const s = sticker.state, page = useRef(null), layer = useRef(null), top = useRef(null);
  const tasks = s.tasks.map((t, i) => t && (i !== 2 || s.met >= 1)), done = tasks.filter(Boolean).length, double = s.double - (s.met < 3 ? RUN_PAY : 0), full = double >= TARGET;
  useRun(page, layer); useLinks(page, layer);
  // a line under the top card once the page has gone under it
  useEffect(() => watch(top.current, (on) => page.current && page.current.classList.toggle("stuck", !on), false, 0), []);
  // a game: its scene plays, and what it pays goes to the target, or to the balance when the target is out of sight
  const play = async (id) => {
    if (s.busy) return;
    const on = stage(page.current, layer.current);
    if (s.met < RUN) { on.clear(); sticker.meet(RUN); }
    const to = on.sees("target") && !full ? "target" : "coins";
    sticker.busy(true); on.act(id);
    await wait(reducedMotion() ? 0 : 520);
    await on.toss("coin", on.at(id, id === "domino" ? .36 : 0, -.1), on.at(to), { from: .3 });
    on.act(to); sticker.land({ coins: PLAY_PAY, what: PLAY[id][0].toUpperCase() }); sticker.busy(false);
  };
  const open = (name, what) => () => { const e = page.current.querySelector(`[data-at="${name}"]`); if (e && !reducedMotion()) again(e, "go"); soon(what)(); };
  return html`<section class="screen sk" aria-label="Home">
    <div class="sk-page scroll" ref=${page}>
      <i class="sk-start" ref=${top}></i>
      <header class="sk-bar-top"><${TopCard} /></header>
      <div class="sk-board">
        <${Tile} class="says w4" onClick=${() => nav.go("/sticker/trove")} label="The event's time: open the event"><${Board} say=${s.say} /><//>
        <${Tile} class="alerts w2" sk="alerts" onClick=${() => sticker.open("alerts")} label=${s.alerts ? "Alerts are on" : "Turn on alerts: +$0.50"}>
          <h3>${s.alerts ? "Alerts are on" : "Turn on alerts"}</h3><span class=${"sk-tog" + (s.alerts ? " on" : "")}><i><${Bell} w=${80} look="flat" led /></i></span>
        <//>
        <${Tile} class="event w4" sk="event" onClick=${() => nav.go("/sticker/trove")} label="Win the $4,000 Prize: open the event" style=${`--scene:url("${forest(671, 600)}")`}>
          <span class="wd"><small>Win the</small><b>${"$4,000"}</b><small>Prize</small></span><span class="cast hop"><${Fox} w=${540} led /></span>
        <//>
        <${Tile} class=${"double w2" + (full ? " full" : "")} onClick=${open("target", "Double Your Coins!")} label=${`Double Your Coins: ${fmt.short(double)} of 400K`}>
          <h3>Double Your Coins!</h3><span class="hop aim"><span data-at="target" class="hit"><${Pic} n="target" w=${138} /></span></span><b class="x2" key=${"x" + full}>2x</b>
          <${Bar} at=${double} of=${TARGET} w=${273} h=${28} /><small>${fmt.short(double)}</small>
        <//>
        <${Tile} class="cashr w2" onClick=${open("safe", "Cash Rewards")} label="Cash Rewards"><h3>Cash Rewards</h3><span class="hop"><span data-at="safe" class="safe"><${Pic} n="safeBox" w=${244} /><${Pic} n="safeDoor" w=${244} class="door" /></span></span><//>
        <${Streak} s=${s} />
        <${Tile} class="tasks w4" sk="tasks" onClick=${() => sticker.open("tasks")} label=${`Bonus Tasks: ${done} of 5 done`}>
          <h2>Bonus Tasks</h2><${Chip}><${Roll} value=${String(done)} /> of 5<//>
          <ul>${TASKS.map((t, i) => html`<li><${Pic} n=${t.game} w=${64} look="flat" /><b>${t.title}</b><i data-at=${"task" + i} class=${"tick" + (tasks[i] ? " on" : "")}>${tasks[i] && html`<${Check} />`}</i></li>`)}</ul>
        <//>
        <${Game} id="domino" play=${play} /><${Game} id="dice" play=${play} />
        <${Ticket} />
        <${Game} id="blocks" play=${play} /><${Game} id="tubes" play=${play} />
      </div>
      <div class="sk-air" ref=${layer} aria-hidden="true"></div>
    </div>
    <${Tabs} nav=${nav} />
    <${Popups} nav=${nav} of=${["day", "tasks", "alerts", "cash"]} />
  </section>`;
}

/* ---------- the popups ---------- */

function Card({ name, tone, title, chip, art, children, close = true, light }) {
  const box = useRef(null);
  useEffect(() => { if (box.current && document.hasFocus()) box.current.focus({ preventScroll: true }); }, []);
  return html`<div class=${"sk-card " + tone} role="dialog" aria-modal="true" aria-label=${name} tabindex="-1" ref=${box}>
    ${art && html`<span class="art">${art}</span>`}${title && html`<h2 class=${"ttl" + (title.length > 16 ? " long" : "")}>${title}</h2>`}${chip}${children}
    ${close && html`<button class="sk-x" onClick=${press(() => sticker.close())}>${close === true ? "Close x" : close}</button>`}
  </div>${light}`;
}

/** the daily gift: a tap opens it, the lid flies off and what is in it comes out; Collect sends it to the balance */
function DayCard() {
  const s = sticker.state, n = useCount(s.opened ? GIFT : 0, { ms: 900, delay: 250 }), box = useRef(null);
  return html`<${Card} name="Daily gift" tone="gift" title=${s.opened ? "Day 2, done!" : "Your daily gift"} close=${!s.opened}>
    <button class=${"sk-gift" + (s.opened ? " open" : " wait")} ref=${box} data-sk="gift" aria-label="Open the gift" disabled=${s.opened} onClick=${press(() => sticker.openGift())}>
      <span class="rays"></span>
      ${s.opened && [[-300, -120, -24], [286, 40, 20], [-196, -214, -10], [-330, 60, 14], [-40, -236, 4], [-262, 196, -30], [300, 206, 26]].map(([x, y, r], i) => html`<${Pic} n=${i % 3 === 1 ? "bill" : "coin"} w=${i % 3 === 1 ? 170 : 124 - (i % 2) * 24} class="bit" style=${`--x:${x};--y:${y};--r:${r}deg;--d:${i * 35}ms`} />`)}
      <${Parts} of=${["gift", "giftLid"]} w=${430} />
    </button>
    <p class="big">${s.opened ? "+" + fmt.coins(n) : "Tap to open"}</p><p class="sub">${s.opened ? "Come back tomorrow for cash" : "A gift for every day you play"}</p>
    ${s.opened ? html`<${Key} sk="go" tone="gold" class="wide mo-highlight" onClick=${() => { const from = rectOf(box.current); sticker.claimDay(); pay(from, { coins: GIFT }); }}>Collect<//>`
      : html`<${Key} sk="go" tone="gold" class="wide mo-highlight" onClick=${() => sticker.openGift()}>Open it<//>`}
  <//>`;
}

function TasksCard() {
  const s = sticker.state, n = s.tasks.filter(Boolean).length, all = n === TASKS.length;
  return html`<${Card} name="Bonus Tasks" tone="tasks" title="Bonus Tasks" art=${html`<${Pic} n="list" w=${270} />`} chip=${html`<${Chip} class="cnt"><${Roll} value=${String(n)} /> of 5<//>`} close=${s.playing == null}>
    <ul class="rows">${TASKS.map((t, i) => html`<li class=${s.tasks[i] ? "done" : ""}><${Pic} n=${t.game} w=${112} look="flat" /><span><b>${t.title}</b><small>${t.where}</small></span><${Coins} n=${t.pay} />
      ${s.tasks[i] ? html`<span class="ok" key="ok"><${Check} /></span>` : html`<${FillKey} state=${s.playing === i ? 1 : 0} ms=${1100} words=${["Play", "Playing"]} sk=${"play" + i} off=${s.playing != null && s.playing !== i} onClick=${() => sticker.playTask(i)} />`}</li>`)}</ul>
    <${Key} sk="go" class=${"wide" + (all ? " mo-highlight" : "")} tone=${all ? "gold" : "grey"} off=${!all || s.paid} onClick=${() => { sticker.collectTasks(); pay(middle(), { coins: ALL_PAY }); }}>${s.paid ? "Collected" : `Collect ${fmt.short(ALL_PAY)}`}<//>
  <//>`;
}

function AlertsCard() {
  const s = sticker.state, first = useRef(!s.alerts);
  const on = () => { if (s.alerts) return; sticker.turnOn(); };
  return html`<${Card} name="Turn on alerts" tone="alerts" title=${s.alerts ? "You’re all set!" : "Turn on alerts"} close=${s.alerts ? false : "Maybe later"}>
    <span class="push" key=${"p" + s.alerts}><${Pic} n=${s.alerts ? "cash" : "bill"} w=${120} look="flat" /><span><b>${s.alerts ? `+${fmt.cash(ALERT_PAY)} for you` : "You earned $1.50!"}</b><small>${s.alerts ? "Thanks for turning alerts on" : "A friend reached 50K coins"}</small></span><small>now</small></span>
    <button class=${"sk-tog huge" + (s.alerts ? " on" : "")} role="switch" aria-checked=${s.alerts} aria-label="Alerts" data-sk="tog" onClick=${press(on)}><i><${Bell} w=${186} look="flat" /></i></button>
    <p class="sub">${s.alerts ? "We’ll ring when there’s cash" : "Never miss a cash reward"}</p>
    ${s.alerts ? html`<${Key} sk="go" tone="gold" class="wide mo-highlight" onClick=${() => { const win = first.current; sticker.close(); if (win) pay(middle(), { cash: ALERT_PAY }); }}>${first.current ? "Collect $0.50" : "Done"}<//>`
      : html`<${Key} sk="go" tone="gold" class="wide mo-highlight" onClick=${on}>Turn on, get $0.50<//>`}
  <//>`;
}

function CashCard() {
  const s = sticker.state, sum = useRef(s.cash), sent = s.sending === "sent", none = sum.current < .01;
  return html`<${Card} name="Cash out" tone=${none ? "none" : "cash"} title=${sent ? "Cash out successful" : none ? "Oh no!" : "Well done!"} close=${s.sending == null && !none ? "Keep playing" : false} art=${html`<span class=${"flyer" + (s.sending ? " " + s.sending : "")}><${Pic} n=${none ? "lock" : "plane"} w=${none ? 190 : 270} /></span>`}>
    <div class="slip"><p>${sent ? "Your money is on the way." : none ? "Looks like you need to play more" : "Earned and ready to cashout."}</p><b class="sum">${fmt.cash(sum.current)}</b>
      <dl><div><dt>Game coins</dt><dd>${fmt.coins(s.coins)}</dd></div><div><dt>Converts in</dt><dd>2h 25m</dd></div></dl>${sent && html`<b class="stamp">Sent</b>`}</div>
    ${sent || none ? html`<${Key} sk="go" tone=${none ? "violet" : "gold"} class="wide" onClick=${() => sticker.close()}>${none ? "Back to Home" : "Done"}<//>`
      : html`<${FillKey} sk="go" class="wide" state=${s.sending ? 1 : 0} ms=${1500} tones=${["gold", "gold"]} words=${["Cashout", "Cashing out…"]} onClick=${() => { if (!s.sending) sticker.send(); }} />`}
  <//>`;
}

function InCard() {
  return html`<${Card} name="You’re in!" tone="in" title="You’re in!" close=${false} art=${html`<${Fox} w=${500} />`} light=${html`<${Confetti} n=${34} spread=${1.2} />`}>
    <p class="big">${fmt.coins(GOAL)}<${Pic} n="gem" w=${96} /></p><p class="sub">You qualified for a share of the ${"$4,000"} prize. Keep collecting to grow it.</p>
    <${Key} sk="go" tone="gold" class="wide mo-highlight" onClick=${() => sticker.goIn()}>Go to the event<//>
  <//>`;
}

const CARDS = { day: DayCard, tasks: TasksCard, alerts: AlertsCard, cash: CashCard, in: InCard };

/** the popup that is up, over a plain dim (no blur: it would be painted again with every move under it); it leaves before it is gone */
function Popups({ of }) {
  const now = of.includes(sticker.state.popup) ? sticker.state.popup : null, [shown, setShown] = useState(now);
  useEffect(() => {
    if (now) { setShown(now); return; }
    const t = setTimeout(() => setShown(null), reducedMotion() ? 0 : 220);
    return () => clearTimeout(t);
  }, [now]);
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape" && sticker.state.popup && sticker.state.popup !== "in" && !sticker.state.opened) sticker.close(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, []);
  const up = now || shown;
  if (!up) return null;
  return html`<div class=${"sk-pop" + (now ? "" : " out")} key=${up}><${CARDS[up]} /></div>`;
}

/* ---------- the event ---------- */

export function StickerTrove({ nav }) {
  useStore(sticker);
  const s = sticker.state, e = s.ev, box = useRef(null), games = useRef({}), from = useRef(null);
  const gems = useCount(Math.min(e.gems, e.in ? Infinity : GOAL), { ms: 700, run: s.run }), share = useCount(sticker.share(e.gems), { ms: 900, run: s.run + (e.in ? "in" : "") });
  // the emeralds just won fly to the bar's emerald, and count once they land
  useEffect(() => {
    if (!e.gain) return;
    sticker.busy(true);
    flyTo(rectOf(from.current) || middle(), onTop('[data-sk="gem"]'), Math.min(9, 4 + Math.round(e.gain / 150)), src("gem", "flat")).then(() => { sticker.busy(false); sticker.gather(); });
  }, [e.gain]);
  const left = BOXES - e.boxes;
  return html`<section class="screen sk sk-trove" aria-label="Treasure Trove">
    <div class="sk-page scroll">
      <header class="sk-scene" style=${`--scene:url("${forest(1080, 860, true)}")`}>
        <button class="sk-back" aria-label="Back" onClick=${press(() => nav.back())}><${BackIcon} /></button>
        <span class="wd"><small>Win the</small><b>${"$4,000"}</b><small>Prize</small></span><${Flaps} class="lg" />
        <span class="cast hop"><${Fox} w=${697} tap /></span>
      </header>
      <div class=${"sk-goal" + (e.in ? " is-in" : "")} key=${"goal" + e.in}>
        ${e.in ? html`<span class="wd"><h2>Grow your share</h2><p>${fmt.coins(gems)} emeralds, yours</p></span><b class="shr">${fmt.cash(share)}</b><span class="mini" data-sk="gem"><${Pic} n="gem" w=${110} /></span>`
          : html`<h2>Qualifying Emeralds</h2><b class="ct">${fmt.coins(gems)}<small> / ${fmt.coins(GOAL)}</small></b><${Bar} at=${e.gems} of=${GOAL} w=${936} h=${52} rider=${html`<span data-sk="gem"><${Pic} n="gem" w=${116} /></span>`} />`}
      </div>
      <div class="sk-board">
        <${Tile} class="boxes">
          <span class=${"box hop" + (e.opening ? " shake" : "") + (e.gain && from.current === box.current ? " open" : "") + (left ? "" : " out")} ref=${box}><${Parts} of=${["crate", "cratePile", "crateLid"]} w=${350} /></span>
          <span class="wd"><h2>Emerald Box</h2><p>${left ? "Open the box to collect your emeralds" : "Out of stock. Two more in 2h 45m"}</p>
            <span class="rw"><${Key} sk="box" tone=${left ? "gold" : "grey"} class=${left && !e.boxes ? "mo-highlight" : ""} off=${!left || e.opening || s.busy} onClick=${() => { from.current = box.current; sticker.openBox(); }}>Open<//><${Chip}><${Roll} value=${String(e.boxes)} /> / ${BOXES}<//></span></span>
        <//>
        <h2 class="hd">Play games to get more</h2>
        ${GAMES.map((g) => html`<${Tile} class="gm"><span class="ic hop" ref=${(el) => { games.current[g.id] = el; }}><${Pic} n=${g.id} w=${178} /></span>
          <span class="wd"><h3>${g.name}</h3><p>${g.words}</p><span class="speed">${[0, 1, 2].map((i) => html`<${Pic} n="gem" w=${52} look="flat" class=${i < g.gems ? "" : "off"} />`)}</span></span>
          <${FillKey} sk=${"game-" + g.id} tones=${["green", "green"]} state=${e.playing === g.id ? 1 : 0} ms=${1300} words=${["Play", "Playing"]} off=${s.busy || (e.playing && e.playing !== g.id)} onClick=${() => { from.current = games.current[g.id]; sticker.playGame(g.id); }} /><//>`)}
      </div>
    </div>
    <${Popups} of=${["in"]} />
  </section>`;
}

/* ---------- around the screens: the debug menu and the website's Flows tab ----------
   The "Sticker look" group in the debug menu (core/debug.js) opens the Home, any popup or the event; what it returns is how the website's
   web-app page runs it (core/embed.js). main.js calls it once. */

/** Play: the gift, the tasks, the alerts, the cash out, then the event to You're in! */
function stickerStory() {
  const q = (sk) => onTop(`[data-sk="${sk}"]:not(:disabled)`);
  let looked = false;
  return () => {
    const s = sticker.state, e = s.ev;
    if (s.busy || s.playing != null || s.sending === "going" || e.opening || e.playing || e.gain) return null;
    if (s.popup === "tasks" && !s.paid) { const i = s.tasks.indexOf(false); return i < 0 ? q("go") : q("play" + i); }
    if (s.popup) return q("go");
    if (q("box") || q("game-domino")) return e.in ? "done" : e.gems >= GOAL ? null : q("box") || q("game-domino");
    if (s.place === "home" || s.place === "event" || s.place === "in") {
      if (e.in) return "done";
      if (s.met < RUN) return null;   // the coin's run
      if (!s.day) return q("claim");
      if (!s.paid) return q("tasks");
      if (!s.alerts) return q("alerts");
      if (s.cash > 0) return q("cash");
      return q("event");
    }
    if (looked) return "done";   // started at one popup: it, and the Home behind it
    looked = true;
    return null;
  };
}

export function stickerFeature(nav) {
  const go = (id) => {
    const to = id === "event" || id === "in" ? "/sticker/trove" : "/sticker";
    sticker.start(id);
    if (nav.path !== to) { if (nav.path === "/" && to !== "/sticker") nav.go("/sticker"); if (nav.path === "/sticker/trove") nav.back(); else nav.go(to); }
    const p = document.querySelector(".layer.on .sk-page"); if (p) p.scrollTop = 0;
  };
  const group = () => debug.set("sticker", { title: "Sticker look", scope: ["/", "/sticker", "/sticker/trove"], items: PLACES.map(([id, name]) => ({
    label: name, pick: nav.path.startsWith("/sticker") && sticker.state.place === id, run: () => go(id) })) });
  group();
  sticker.subscribe(group); nav.subscribe(group);
  const machine = {
    subscribe: sticker.subscribe,
    get version() { return sticker.version; },
    start(id = "home") { if (!PLACES.some(([p]) => p === id)) throw new Error("no such place"); go(id); },
    show(id) { if (!PLACES.some(([p]) => p === id)) return false; go(id); return true; },
    stateId: () => sticker.state.popup || (nav.path === "/sticker/trove" ? "event" : "home"),
  };
  return { id: "sticker", name: "Sticker look", machine, scenario: () => sticker.state.place, setup: () => {}, story: stickerStory };
}
