/* The Sticker look (#/sticker): the Home, four popups (the daily gift, Bonus Tasks, Turn on alerts, Cash out) and the Treasure Trove
   (#/sticker/trove) with You're in!, in a style to try: a board of rounded tiles in flat colours, bold type and die-cut stickers with an ink
   outline, on our own blues, navy, fonts, coins and fox. It is not in Figma: it is a sketch in code beside today's app, reached from the debug
   menu and the website's Flows tab, and changes nothing of the app's own Home.

   Everything is drawn in code: the pictures in ui/sticker-art.js, the rest CSS (sticker.css). It is made to be light on a phone:
     - a picture is painted once, and then only moved (transform, opacity): no blur, no filter, no shadow that grows, no canvas, no video;
     - nothing runs by itself. A part moves when it is tapped, when it is won or when it first comes into sight (Tile), and then rests. The
       two that are alive (the fox, the bell) make single short moves set off by a timer, only while they are in sight
       and the page is in front (useAlive): between them the phone draws nothing;
     - the event's time is counted in minutes.
   With reduced motion nothing moves. The moves are the app's (motion.css), the flights ui/fly.js. */
import { html, useState, useEffect, useRef } from "../../vendor/htm-preact.js";
import { press, useCount, BackIcon } from "../ui/kit.js";
import { Pic, Parts, src, doodles, waves, crest, forest } from "../ui/sticker-art.js";
import { flyTo, rectOf } from "../ui/fly.js";
import { Roll, Confetti } from "../ui/motion.js";
import { soon } from "../ui/toast.js";
import { useStore } from "../core/store.js";
import { useRemaining } from "../core/clock.js";
import { reducedMotion } from "../core/platform.js";
import { onTop } from "../core/nav.js";
import { fmt } from "../core/format.js";
import { debug } from "../core/debug.js";
import { MY_CODE } from "../core/referral.js";
import { sticker, TASKS, ALL_PAY, GIFT, ALERT_PAY, GAMES, GOAL, PRIZE, BOXES, PLACES } from "../core/sticker.js";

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
  const el = useRef(null);
  useEffect(() => watch(el.current, () => el.current.classList.add("in"), true), []);
  const all = { ref: el, class: "sk-tile " + cls, "data-sk": sk, "aria-label": label, style };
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

/** the fox hugging his sack. Between moves he rests, smiling; a move is one short piece of acting (sticker.css, fx-*), every part with its own
    timing: hello (a little hop, a wave, he says it and laughs with his eyes shut, his hat and tail catch up), look (he glances at the money, then
    back at you, pleased) and breathe (a breath and a blink). Two rigs, one over the other: all the white edges, then all the ink, moving
    together, so no edge shows between two parts. With tap, a tap on him is another hello */
const ACTS = ["hello", "breathe", "look", "breathe", "look", "breathe"];
function Fox({ w, class: cls = "", tap }) {
  const el = useRef(null), n = useRef(0);
  const act = (name) => { const e = el.current; ACTS.forEach((a) => e.classList.remove("fx-" + a)); again(e, "fx-" + name); };
  useAlive(el, () => act(ACTS[n.current++ % ACTS.length]), { first: 900, every: [5200, 7800] });
  const part = (look) => (name) => html`<${Pic} n=${name} look=${look} class=${name} />`;
  const rig = (look) => { const p = part(look), ink = look === "ink"; return html`<span class="all">${p("fxTail")}<span class="arm">${p("fxPaw")}${p("fxArm")}</span>${p("fxBody")}
    <span class="head">${p("fxEarL")}${p("fxEarR")}${p("fxFace")}${ink && html`<span class="eyes">${p("fxWhites")}${p("fxIris")}${p("fxLids")}</span>${["fxShut", "fxHappy", "fxBrows", "fxSmile", "fxLaugh"].map(p)}`}${p("fxHat")}</span></span>`; };
  return html`<span ref=${el} class=${"sk-fox " + cls} style=${`--fw:${w}`} onClick=${tap && press(() => { if (!reducedMotion()) act("hello"); })}>${rig("edge")}${rig("ink")}<${Pic} n="fxSack" class="fxSack" /><span class="all">${part("ink")("fxHug")}</span></span>`;
}

function Bell({ w, look = "" }) {
  const el = useRef(null);
  useAlive(el, (e) => again(e, "ring"), { first: 500, every: [6000, 9000] });
  return html`<span ref=${el} class="sk-bell"><${Pic} n="bell" w=${w} look=${look} /></span>`;
}

/* ---------- what was won, flying to its balance ---------- */
const pay = async (from, won) => {
  sticker.busy(true);
  const coins = !!won.coins, to = onTop(coins ? '[data-sk="coins"] .sk-pic' : '[data-sk="cash"]'), pic = src(coins ? "coin" : "bill", "flat");
  await flyTo(from, to, coins ? 10 : 6, coins ? pic : [pic], { onLand: (k) => { if (k === 1) sticker.land(won); } });
  sticker.busy(false);
};
/** the middle of the screen in front: where a popup's prize was as it goes */
const middle = () => { const r = rectOf(onTop(".sk")); return { x: r.x + r.w / 2, y: r.y + r.h * .46, w: 0, h: 0 }; };

/* ---------- the Home ---------- */

function TopCard() {
  const s = sticker.state, coins = useCount(s.coins, { ms: 900, run: s.run }), cash = useCount(s.cash, { ms: 700, run: s.run });
  return html`<div class="sk-top">
    <span class="co" data-sk="coins"><${Pic} n="coin" w=${104} /><span><b>${fmt.coins(coins)}</b><small>Game coins</small></span></span>
    <span class="cv" aria-label="Converts in 2 hours 25 minutes"><svg viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="57" /><circle cx="66" cy="66" r="57" pathLength="100" stroke-dasharray="62 100" /></svg><b>2h 25</b></span>
    <${Key} class="cash" sk="cash" onClick=${() => sticker.open("cash")}><b>${fmt.cash(cash)}</b><small>Cash out</small><//>
  </div>`;
}

const DAYS = [null, null, "bill", "coin", "coin", "coin", "bill"];
function Streak({ s }) {
  return html`<${Tile} class="streak">
    <${Pic} n="flame" w=${128} class="hop fire" />
    <h2>Day ${s.day ? 2 : 1} streak</h2><p>Reach the target every day</p><${Chip} tone="gold">23h 45m<//>
    <ol>${DAYS.map((pic, i) => html`<li class=${i === 0 || (i === 1 && s.day) ? "done" : i === 1 ? "now" : ""}>
      ${i === 1 && !s.day ? html`<${Key} tone="gold" class="mo-highlight" sk="claim" onClick=${() => sticker.open("day")}>Claim<//>`
        : html`<span class="day" key=${"d" + (i === 1 && s.day)}>${i < 2 ? html`<${Check} />` : html`<${Pic} n=${pic} w=${pic === "bill" ? 88 : 68} look="flat" />`}</span>`}<small>${i + 1}</small></li>`)}</ol>
  <//>`;
}

function Ticket() {
  const [copied, copy] = useState(0), el = useRef(null);
  const tap = () => { copy(2); again(el.current, "tug"); try { navigator.clipboard.writeText(MY_CODE).catch(() => {}); } catch (e) {} setTimeout(() => copy(0), 2200); };
  return html`<${Tile} class="ticket" sk="ticket"><span ref=${el} class="tk">
    <span class="hd"><h2>Invite a friend</h2><b>${"$20"}</b><p>Per friend, paid in cash as they play</p></span>
    <span class="st"><svg class="bars" viewBox="0 0 330 92" preserveAspectRatio="none" aria-hidden="true"><path d=${[0, 14, 22, 42, 56, 64, 84, 96, 104, 124, 138, 150, 158, 178, 192, 206, 214, 234, 246, 260, 268, 288, 302, 314, 324].map((x, i) => `M${x} 0h${[8, 4, 12, 5, 4, 14, 6, 4, 12, 8, 4][i % 11]}v92h-${[8, 4, 12, 5, 4, 14, 6, 4, 12, 8, 4][i % 11]}z`).join("")} /></svg>
      <${Key} tone="white" onClick=${tap}><${Roll} value=${copied ? "Copied" : MY_CODE} /><//></span></span>
    <${Pic} n="fox" w=${330} class="hop pal" />
  <//>`;
}

const PLAY = [["domino", "Domino Legends", 3], ["dice", "Yatzy", 2], ["blocks", "Block Blitz", 2], ["tubes", "Water Sort", 1]];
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
  const s = sticker.state, page = useRef(null), foot = useRef(null), done = s.tasks.filter(Boolean).length;
  // the head's foot goes under the top card once the head has scrolled by
  useEffect(() => watch(foot.current, (on) => page.current && page.current.classList.toggle("stuck", !on), false, 0), []);
  return html`<section class="screen sk" aria-label="Home">
    <div class="sk-page scroll" ref=${page}>
      <header class="sk-bar-top" style=${`--crest:url("${crest()}")`}><${TopCard} /></header>
      <div class="sk-head" style=${`--doodles:url("${doodles()}")`}>
        <${Tile} class="double" onClick=${soon("Double Your Coins!")} label="Double Your Coins: 200k of 400k">
          <${Pic} n="target" w=${236} class="hop aim" /><span class="wd"><h2>Double Your Coins!</h2><${Bar} at=${200} of=${400} w=${500} h=${64}>200k / 400k<//></span><b class="x2 hop">2x</b>
        <//>
        <${Streak} s=${s} />
        <img class="waves" src=${waves()} alt="" draggable="false" ref=${foot} />
      </div>
      <div class="sk-board">
        <${Tile} class="event" sk="event" onClick=${() => nav.go("/sticker/trove")} label="Win the $4,000 Prize: open the event" style=${`--scene:url("${forest(1016, 600)}")`}>
          <span class="wd"><small>Win the</small><b>${"$4,000"}</b><small>Prize</small></span><${Flaps} />
          <span class="cast hop"><${Fox} w=${608} /></span><${Pic} n="gems" w=${190} class="hop pile" />
        <//>
        <${Tile} class="tasks half" sk="tasks" onClick=${() => sticker.open("tasks")} label=${`Bonus Tasks: ${done} of 5 done`}>
          <h2>Bonus Tasks</h2><${Pic} n="list" w=${262} class="hop" /><span class="dots">${s.tasks.map((t) => html`<i class=${t ? "on" : ""}>${t && html`<${Check} />`}</i>`)}</span>
        <//>
        <${Tile} class="cashr half" onClick=${soon("Cash Rewards")} label="Cash Rewards"><h2>Cash Rewards</h2><${Pic} n="safe" w=${370} class="hop" /><//>
        <${Ticket} />
        <${Tile} class="alerts" sk="alerts" onClick=${() => sticker.open("alerts")} label=${s.alerts ? "Alerts are on" : "Turn on alerts: +$0.50"}>
          <span class="wd"><h2>${s.alerts ? "Alerts are on" : "Turn on alerts"}</h2><p>${s.alerts ? "We’ll ring when there’s cash" : "Never miss a cash reward"}</p></span>
          <span class=${"sk-tog" + (s.alerts ? " on" : "")}><i><${Bell} w=${92} look="flat" /></i></span>
        <//>
        <h2 class="hd">Keep playing</h2>
        ${PLAY.map(([id, name, n]) => html`<${Tile} class="game half" onClick=${soon(name)} label=${name}><${Pic} n=${id} w=${214} class="hop" /><h3>${name}</h3>
          <span class="speed">${[0, 1, 2].map((i) => html`<${Pic} n="coin" w=${46} look="flat" class=${i < n ? "" : "off"} />`)}</span><//>`)}
      </div>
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
