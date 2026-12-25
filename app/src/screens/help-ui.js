/* Help, from the Figma page "Home - Help" (file xx3Wl01iiG5MWSoqtC0vz8; the designer's page is "Chatbot" in Best-Play_App): the Profile tab,
   the Help home (Ask Besty, the popular questions), All questions with its search, an answer page for each question with "Did this fix
   it?", and the chat with Besty, with its round chat button over the lists. core/help.js has the questions, the answers and what Besty
   says; help.css says how it is sized (Figma pixels times --u, 1080 wide).

   What opens what: the Profile's Ask Besty card, its Help Center and the Help home's Chat now open the chat ("Contact Support" too); its
   Learn card opens the answer on earning more. A question opens its answer; on an answer, NO opens the chat, which says which answer did
   not help; YES thanks the player. A search with no result offers to ask Besty, with the words typed already in the box. In the chat a
   question Besty finds is a card that opens its answer. Back always goes where the player came from (core/nav.js: a path is a stack).

   Each screen's head stays put and only what is under it scrolls, as in the chat: the Profile's head, the Help home's hero, All
   questions' back and search box, an answer's head.

   The chat button (Figma "Help/Chat widget") is on All questions and on the answers; the Help home has Chat now in its hero, always in
   sight. The design has two options: Option 1 (fixed, bottom right) is what the app does; Option 2 (the player drags it, and it keeps to
   the nearer side) is in the debug menu ("Chat button"). */
import { html, useState, useEffect, useRef } from "../../vendor/htm-preact.js";
import { press, useEntered } from "../ui/kit.js";
import { soon, toast } from "../ui/toast.js";
import { TabBar } from "../ui/tab-bar.js";
import { debug } from "../core/debug.js";
import { useStore } from "../core/store.js";
import { fmt } from "../core/format.js";
import { help, POPULAR, BY_ID, USER_ID, MAX, BESTY, search, answer } from "../core/help.js";
import { embed } from "../core/embed.js";
import { become } from "../core/player.js";
import { bonuses } from "../core/bonuses.js";
import { cashout } from "../core/cashout.js";
import { InviteBanner } from "./referral-ui.js";
import { onTop } from "../core/nav.js";

const A = (f) => "assets/help/" + f;
const noop = () => {};
export const APP_VERSION = "v1.7.2";   // the design's; the app has no version number of its own yet

/** "the **bigger** reward" -> the words with the bold parts in <b> */
export const rich = (s) => String(s).split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? html`<b>${part}</b>` : part));

// the screens' routes (main.js): the Profile tab, its Help home, All questions, an answer from any of them, and the chat over any of them
export const HELP_ROUTES = ["/profile", "/profile/help", "/profile/help/all"];
export const ANSWER_ROUTES = HELP_ROUTES.map((p) => p + "/q/:id");
export const CHAT_ROUTES = [...HELP_ROUTES, ...ANSWER_ROUTES].map((p) => p + "/chat");

// the arrow, the chevron and the tick, as the design draws them
const ARROW = html`<svg viewBox="0 0 61.871 51.791" aria-hidden="true"><path d="M61.871 22.5355H12.8621L30.6466 4.75104L25.8955 0L0 25.8955L25.8955 51.791L30.6466 47.04L12.8621 29.2555H61.871V22.5355Z" /></svg>`;
const CHEVRON = html`<svg class="hp-chev" viewBox="0 0 25.8 44.54" aria-hidden="true"><path d="M1.77 1.77L22.27 22.27L1.77 42.77" /></svg>`;
const TICK = html`<svg viewBox="0 0 69 69" aria-hidden="true"><path d="M14.85 35.95L27.45 48.55L52.65 21.55" /></svg>`;
const SEND = html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h13M12 5l7 7-7 7" /></svg>`;
const DRAWN = { arrow: ARROW, chevron: CHEVRON, tick: TICK, send: SEND };

/** an icon of the Help (Figma "Help/Icon/<Name>"): Chat, Rocket, Search and Bubble are pictures (assets/help/<name>.svg) in the colour
    of the place they are in; Arrow, Chevron, Tick and Send are drawn here, in theirs (the Tone of Arrow and Chevron) */
export const HelpIcon = ({ name = "chat" }) => DRAWN[name] || html`<i class="hp-ic" style=${`-webkit-mask-image:url(${A(name + ".svg")});mask-image:url(${A(name + ".svg")})`} aria-hidden="true"></i>`;
const icon = (name) => HelpIcon({ name });

/** a question's picture (Figma "Help/Question icon/<Name>"): in its card's tile, at the top of its answer and in a card Besty sends */
export const QuestionIcon = ({ icon: ic = "coins", cls, style }) => html`<img class=${cls} style=${style} src=${A(`q-${ic}.webp`)} alt="" />`;

/** Besty's picture (Figma "Help/Besty"): 131 across by its messages, 158 with a white ring in the chat's head (big) */
export const BestyFace = ({ big = false }) => html`<span class=${"hp-face" + (big ? " big" : "")}><img src=${A("besty.webp")} alt="" /></span>`;

/** a page's title (Figma "Help/Heading", Bold 52): Popular questions, All Questions, an answer's lists (list: tighter, over its list) */
export const Heading = ({ text = "Popular questions", list = false }) => html`<h2 class=${list ? "hp-h3" : "hp-h"}>${text}</h2>`;

/** a group's title on the Profile (Figma "Help/Group title", Bold 48): Application Settings, General Information */
export const GroupTitle = ({ text = "Application Settings" }) => html`<h2 class="hp-h2">${text}</h2>`;

/** See all questions, under the Help home's list (Figma "Help/More link", Bold 48 blue/550) */
export const MoreLink = ({ text = "See all questions", onOpen = noop }) => html`<button class="hm-btn hp-more" onClick=${press(onOpen)}>${text}</button>`;

/** the day over the chat (Figma "Help/Day"): TODAY between two lines */
export const Day = ({ day = "TODAY" }) => html`<p class="hp-day"><span>${day}</span></p>`;

/** the green button (Figma "Help/Chat button", Size = Big (Chat now, in the hero) | Small (Ask Besty, Chat with Besty, See all
    questions)): Text, and the chat bubble after it (Icon) */
export const ChatButton = ({ size = "Big", text = "Chat now", icon: withIcon = true, onOpen = noop }) => html`<button
  class=${"hm-btn hp-go" + (size === "Small" ? " small" : "")} onClick=${press(onOpen)}>${text}${withIcon && html` ${icon("chat")}`}</button>`;

/** a question Besty found, in its bubble (Figma "Help/Found card"): the question's picture (Icon), its words (Question), the chevron */
export const FoundCard = ({ icon: ic = "coins", text = "Lots of coins, small payout?", onOpen = noop }) => html`<button class="hm-btn hp-link" onClick=${press(onOpen)}>
  <span class="hp-tile"><${QuestionIcon} icon=${ic} /></span><span>${text}</span>${icon("chevron")}</button>`;

/** the way back (Figma "Help/Back"): the disc in the top-left corner; glass on a picture (the heroes), light on the page */
export const HelpBack = ({ glass = false, onBack = noop }) => html`<button class=${"hm-btn hp-back" + (glass ? " glass" : "")} aria-label="Back" onClick=${press(onBack)}>${icon("arrow")}</button>`;

/** a question in a list (Figma "Help/Question card"): its picture (Icon), its words (Question), the chevron */
export const QuestionCard = ({ icon: ic = "coins", text = "Lots of coins, small payout?", i = 0, onOpen = noop }) => html`<li class="hp-qwrap enter" style=${`--i:${Math.min(i, 7)}`}>
  <button class="hm-btn hp-card hp-q" onClick=${press(onOpen)}>
    <span class="hp-tile"><${QuestionIcon} icon=${ic} /></span>
    <span class="hp-qt">${text}</span>
    ${icon("chevron")}
  </button>
</li>`;

/** the round chat button over the lists (Figma "Help/Chat widget"): Option 1 stays at the bottom right; Option 2 (drag) is moved with a
    finger and settles on the nearer side, where it stays (core/help.js keeps the spot). A tap opens the chat. */
export function ChatWidget({ mode = "fixed", spot = { side: "right", y: 1 }, onOpen = noop, onPlace = noop }) {
  const el = useRef(null), drag = useRef(null), dragged = useRef(false);
  const [live, setLive] = useState(null);   // where the finger has it, while it is moved: { x, y } in px within the screen
  const down = (e) => {
    if (mode !== "drag") return;
    const r = el.current.getBoundingClientRect(), box = el.current.offsetParent.getBoundingClientRect();
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, box, w: r.width, at: null };
    el.current.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.at && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;   // a tap that wobbles is still a tap
    d.at = { x: Math.min(Math.max(0, e.clientX - d.box.left - d.dx), d.box.width - d.w), y: Math.min(Math.max(0, e.clientY - d.box.top - d.dy), d.box.height - d.w) };
    setLive(d.at);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.at) return;
    dragged.current = true;
    // the nearer side, and how far down the room it has (WidgetRoom: from under the back button to above the bottom)
    const room = el.current.offsetParent.querySelector(".hp-wroom").getBoundingClientRect();
    const side = d.at.x + d.w / 2 < d.box.width / 2 ? "left" : "right";
    const y = Math.min(1, Math.max(0, (d.at.y + d.box.top - room.top) / Math.max(1, room.height - d.w)));
    setLive(null);
    onPlace({ side, y });
  };
  const click = () => { if (dragged.current) { dragged.current = false; return; } onOpen(); };
  const style = live ? `left:${live.x}px;top:${live.y}px;right:auto;bottom:auto;transition:none` : `--wy:${spot.y}`;
  return html`<button ref=${el} class=${"hm-btn hp-widget " + mode + (mode === "drag" ? " " + spot.side : "")} style=${style}
    aria-label="Chat with Besty"
    onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${() => { drag.current = null; setLive(null); }} onClick=${press(click)}>
    ${icon("chat")}
  </button>`;
}
// the room Option 2 moves in (its top and bottom), drawn once on each screen that has the button
const WidgetRoom = () => html`<i class="hp-wroom" aria-hidden="true"></i>`;

function useWidget() {
  useStore(help);
  const s = help.state;
  return { mode: s.widget, spot: s.spot, onPlace: (spot) => help.place(spot) };
}

// the chat over this screen: its path with /chat
const chatOf = (nav) => () => nav.go(nav.path.replace(/\/+$/, "") + "/chat");

/* ---------- the Profile tab ---------- */

/** the top of the Profile (Figma "Help/Profile head"): the wave picture and the avatar on it */
export const ProfileHead = () => html`<div class="hp-phead">
  <img class="f" style="--x:0;--y:0;--w:1080;--h:400" src=${A("profile-head.webp")} alt="" />
  <span class="f hp-avatar" style="--x:373;--y:130;--w:336;--h:336" aria-hidden="true"><i class="f" style="--x:105;--y:60;--w:126;--h:126"></i><i class="f" style="--x:27;--y:210;--w:282;--h:198"></i></span>
</div>`;

/** what the player has earned (Figma "Help/Money card"): Total money earned, the amount */
export const MoneyCard = ({ label = "Total money earned", amount = "$0.15" }) => html`<div class="hp-money"><span>${label}</span><b>${amount}</b></div>`;

/** a card of the Profile (Figma "Help/Profile card", Kind = Ask (the green tile with the chat) | Learn (the yellow one with the rocket)):
    the words (Title, and Subtitle when it has one), the chevron */
export const ProfileCard = ({ kind = "Ask", title = "Need a hand? Ask Besty", sub = "Instant answers, 24/7", onOpen = noop }) => html`<button class=${"hm-btn hp-card hp-pcard " + kind.toLowerCase()} onClick=${press(onOpen)}>
  <span class="hp-ptile">${icon(kind === "Ask" ? "chat" : "rocket")}</span>
  <span class="hp-pt"><b>${title}</b>${sub && html`<span>${sub}</span>`}</span>
  ${icon("chevron")}
</button>`;

/** a row of the Profile's settings (Figma "Help/Profile row"): Title, Subtitle, the chevron and the line under it (Divider) */
export const ProfileRow = ({ title = "Language", sub = "Choose your preferred language", divider = true, onOpen = noop }) => html`<li>
  <button class=${"hm-btn hp-row" + (divider ? " line" : "")} onClick=${press(onOpen)}><span><b>${title}</b><span>${sub}</span></span>${icon("chevron")}</button>
</li>`;

/** the bottom of the Profile (Figma "Help/Profile foot", Medium 36 grey/500): the User ID (Besty gives it to the support team) and the version */
export const ProfileFoot = ({ id = USER_ID, version = APP_VERSION }) => html`<p class="hp-foot">User ID: ${id}<br />${version}</p>`;

const SETTINGS = (nav) => [
  ["Application Settings", [
    ["Language", "Choose your preferred language", soon("Language")],
    ["Tell a Friend", "Tell friends to earn money", () => nav.go("/referral")],
    ["Rate Us", "Like the app? Tell us your thoughts", () => bonuses.openRate()],
  ]],
  ["General Information", [
    ["Help Center", "Quick fixes for the most common questions", () => nav.go("/profile/help")],
    ["Contact Support", "Chat with Besty: instant answers", () => nav.go("/profile/chat")],
    ["Terms And Conditions", "Read our terms of use", soon("Terms And Conditions")],
    ["Privacy Policy", "How we handle your data", soon("Privacy Policy")],
  ]],
];

/** the Profile page (Figma "Help/Profile page"), at its whole length; invite: the Referral's banner, or nothing (the Profile passes
    InviteBanner, there while a friend flow is on, as on the Home); head: off for the part that scrolls, under the head that stays */
export function ProfilePage({ nav, amount = "$0.15", invite = null, head = true }) {
  return html`
    ${head && html`<${ProfileHead} />`}
    <div class="hp-pbody">
      <${MoneyCard} amount=${amount} />
      ${invite}
      <${ProfileCard} kind="Ask" title="Need a hand? Ask Besty" sub="Instant answers, 24/7" onOpen=${() => nav.go("/profile/help")} />
      <${ProfileCard} kind="Learn" title="Learn how to maximize your earnings?" sub="" onOpen=${() => nav.go("/profile/q/coins")} />
      ${SETTINGS(nav).map(([head, rows]) => html`<${GroupTitle} text=${head} />
        <ul class="hp-rows">${rows.map(([t, s, go], i) => html`<${ProfileRow} key=${t} title=${t} sub=${s} divider=${i < rows.length - 1} onOpen=${go} />`)}</ul>`)}
      <${ProfileFoot} />
    </div>`;
}

/** the Profile tab (Figma "Help/Profile screen"): the head staying put, the rest of the page scrolling under it, over the tabs (Tab bar,
    Current=Profile) */
export function Profile({ nav }) {
  useStore(cashout);
  const co = cashout.state, scroller = useRef(null);
  // what the player has earned: what is in the wallet now and what was just cashed out (core/cashout.js)
  const earned = (co.balance || 0) + (co.paid || 0);
  return html`<section class="screen hp fig">
    <${ProfileHead} />
    <div class="hp-scroll" ref=${scroller}><${ProfilePage} head=${false} nav=${nav} amount=${fmt.cash(earned)} invite=${html`<${InviteBanner} nav=${nav} />`} /></div>
    <${TabBar} nav=${nav} on="profile" onTop=${() => scroller.current && scroller.current.scrollTo({ top: 0, behavior: "smooth" })} />
  </section>`;
}

/* ---------- the Help home ---------- */

/** the top of the Help home (Figma "Help/Hero"): the picture with its shade (darker under the words, so they read on it), the thinking fox
    and its question bubble, Ask Besty, the pill (Status:
    Available 24/7, or You're offline with its dot grey, Offline) and Chat now */
export const HelpHero = ({ online = true, status = online ? "Available 24/7" : "You're offline", onBack = noop, onChat = noop }) => html`<header class="hp-hero">
  <img class="f" style="--x:0;--y:0;--w:1080;--h:781" src=${A("hero-bg.webp")} alt="" />
  <i class="f hp-shade" style="--x:0;--y:0;--w:1080;--h:781" aria-hidden="true"></i>
  <${HelpBack} glass onBack=${onBack} />
  <img class="f" style="--x:46;--y:110;--w:430;--h:471" src=${A("fox-think.webp")} alt="" />
  <span class="f hp-ask" style="--x:364;--y:125;--w:96;--h:96" aria-hidden="true">${icon("bubble")}<b>?</b></span>
  <p class="t c hp-hero-t" style="--x:460;--y:130;--w:574;--fs:48">Got a question?</p>
  <h1 class="t c hp-hero-t" style="--x:460;--y:196;--w:574;--fs:100">ASK <em>BESTY!</em></h1>
  <p class="t c hp-hero-s" style="--x:489;--y:344;--w:516;--fs:42">Get help with coins, cash outs, rewards and more</p>
  <span class=${"f hp-pill" + (online ? "" : " off")} style="--x:564;--y:497;--w:349;--h:65"><i></i>${status}</span>
  <${ChatButton} onOpen=${onChat} />
</header>`;

/** the Help home: the hero, staying put with Chat now in it (so no chat button here), and under it the popular questions and See all
    questions, which scroll */
export function HelpHome({ nav }) {
  const root = useRef(null);
  const ready = useEntered(root);
  return html`<section class=${"screen hp fig" + (ready ? " go" : "")} ref=${root}>
    <${HelpHero} online=${help.online()} onBack=${() => nav.back()} onChat=${chatOf(nav)} />
    <div class="hp-scroll">
      <${Heading} text="Popular questions" />
      <ul class="hp-list">${POPULAR.map((x, i) => html`<${QuestionCard} key=${x.id} i=${i} icon=${x.icon} text=${x.popular} onOpen=${() => nav.go("/profile/help/q/" + x.id)} />`)}</ul>
      <${MoreLink} onOpen=${() => nav.go("/profile/help/all")} />
    </div>
  </section>`;
}

/* ---------- All questions ---------- */

/** the search box (Figma "Help/Search bar"): the magnifier, the words (Text, or the placeholder), the clear button when there are words */
export function SearchBar({ value = "", onInput = noop, onClear = noop }) {
  const box = useRef(null);
  return html`<form class="hp-search" role="search" onSubmit=${(e) => { e.preventDefault(); box.current && box.current.blur(); }}>
    ${icon("search")}
    <input ref=${box} type="search" enterkeyhint="search" autocomplete="off" maxlength="80" placeholder="Search questions..." aria-label="Search questions"
      value=${value} onInput=${(e) => onInput(e.currentTarget.value)} />
    ${value && html`<button type="button" class="hm-btn hp-clear" aria-label="Clear the search" onClick=${press(() => { onClear(); box.current && box.current.focus(); })}>×</button>`}
  </form>`;
}

/** nothing there (Figma "Help/No results"): the puzzled fox, Title, Subtitle and a small green button: a search that finds nothing
    (Ask Besty), an answer that is not there any more (See all questions, no icon) */
export const NoResults = ({ title = "No questions match “withdraw bitcoin”", sub = "Besty can still help you with it.", action = "Ask Besty", icon: withIcon = true, onAsk = noop }) => html`<div class="hp-none" role="status">
  <img src=${A("fox-hmm.webp")} alt="" />
  <b>${title}</b>
  <span>${sub}</span>
  <${ChatButton} size="Small" text=${action} icon=${withIcon} onOpen=${onAsk} />
</div>`;

// the All questions on screen (the latest): only it empties the search when it goes, not one sliding away under a new one
let searching = 0;

/** All questions: back and the search box, staying put (what is typed is kept in core/help.js, and emptied when the page is left);
    under them the list (what the search keeps), which scrolls; the chat button */
export function AllQuestions({ nav }) {
  const root = useRef(null);
  const ready = useEntered(root), w = useWidget();
  const q = help.state.query;
  useEffect(() => { const me = ++searching; return () => { if (me === searching) help.find(""); }; }, []);
  const list = search(q);
  const ask = () => { help.open({ draft: q.trim() }); chatOf(nav)(); };
  return html`<section class=${"screen hp fig" + (ready ? " go" : "")} ref=${root}>
    <div class="hp-top"><${HelpBack} onBack=${() => nav.back()} /></div>
    <${SearchBar} value=${q} onInput=${(v) => help.find(v)} onClear=${() => help.find("")} />
    <div class="hp-scroll">
      <${Heading} text=${q.trim() ? (list.length === 1 ? "1 question" : list.length + " questions") : "All Questions"} />
      ${list.length
        ? html`<ul class="hp-list">${list.map((x, i) => html`<${QuestionCard} key=${x.id} i=${i} icon=${x.icon} text=${x.q} onOpen=${() => nav.go("/profile/help/all/q/" + x.id)} />`)}</ul>`
        : html`<${NoResults} title=${`No questions match “${q.trim()}”`} onAsk=${ask} />`}
    </div>
    <${WidgetRoom} />
    <${ChatWidget} ...${w} onOpen=${chatOf(nav)} />
  </section>`;
}

/* ---------- an answer ---------- */

/** the top of an answer (Figma "Help/Answer head"): the light blue picture, the question's picture (Icon), Title and Subtitle */
export const AnswerHead = ({ icon: ic = "coins", title = "Lots of coins, small payout?", sub = "The more active you are, the bigger the earnings", onBack = noop }) => html`<header class="hp-ahead">
  <${HelpBack} glass onBack=${onBack} />
  <${QuestionIcon} cls="f" style="--x:69;--y:185;--w:302;--h:292" icon=${ic} />
  <div class="hp-atx"><h1>${title}</h1><p>${sub}</p></div>
</header>`;

/** a line of a list in an answer (Figma "Help/Step"): its number, or a tick (Check), the words (Text), the line under it (Divider) */
export const Step = ({ n = 1, check = false, text = "The more games you play, the **bigger the reward**.", divider = true }) => html`<li class=${"hp-step" + (divider ? " line" : "")}>
  <span class=${"hp-dot" + (check ? " ok" : "")} aria-hidden="true">${check ? icon("tick") : n}</span><span>${rich(text)}</span>
</li>`;

/** the light card of an answer (Figma "Help/Note"): the orange "i", Title and Text */
export const Note = ({ title = "More coins than last time, but less cash?", text = "Your payout is based on your activity in the games, not only on coins." }) => html`<aside class="hp-note">
  <span class="hp-i" aria-hidden="true">i</span><div><b>${title}</b><p>${rich(text)}</p></div>
</aside>`;

/** "Did this fix it?" (Figma "Help/Feedback", State = Ask | Yes | No): YES and NO; after YES the happy fox thanks the player, after NO the
    sad one offers the chat. Undo asks again. */
export function Feedback({ state = "Ask", onYes = noop, onNo = noop, onChat = noop, onUndo = noop }) {
  if (state === "Yes") return html`<div class="hp-fb done" role="status"><img src=${A("fox-yes.webp")} alt="" /><b>Great, glad it helped! 🎉</b><span>Thanks for letting us know.</span>
    <button class="hm-btn hp-undo" onClick=${press(onUndo)}>Change answer</button></div>`;
  if (state === "No") return html`<div class="hp-fb done" role="status"><img src=${A("fox-no.webp")} alt="" /><b>Sorry it didn't help</b><span>Besty can look into it with you.</span>
    <${ChatButton} size="Small" text="Chat with Besty" onOpen=${onChat} />
    <button class="hm-btn hp-undo" onClick=${press(onUndo)}>Change answer</button></div>`;
  return html`<div class="hp-fb"><b>Did this fix it?</b><div class="hp-yn">
    <button class="hm-btn yes" onClick=${press(onYes)}>YES!</button><button class="hm-btn no" onClick=${press(onNo)}>NO</button>
  </div></div>`;
}

/** an answer's blocks, as core/help.js lists them */
export const Blocks = ({ blocks }) => blocks.map((b, k) => (b.kind === "note"
  ? html`<${Note} key=${k} title=${b.title} text=${b.text} />`
  : html`<section key=${k} class="hp-sec"><${Heading} list text=${b.title} /><ol class="hp-steps">${b.items.map((t, i) => html`<${Step} key=${i} n=${i + 1} check=${b.kind === "checks"} text=${t} divider=${i < b.items.length - 1} />`)}</ol></section>`));

/** an answer page: params.id is the question (core/help.js); its head stays put and the answer under it scrolls. One that does not
    exist (an old link) says so and offers the list */
export function Answer({ nav, params = {} }) {
  const root = useRef(null);
  const ready = useEntered(root), w = useWidget();
  const x = BY_ID[params.id];
  const fb = help.state.feedback[params.id];
  const chat = () => chatOf(nav)();
  if (!x) return html`<section class="screen hp fig go" ref=${root}>
    <div class="hp-top"><${HelpBack} onBack=${() => nav.back()} /></div>
    <div class="hp-scroll"><${NoResults} title="This question isn't here any more" sub="Have a look at all the questions, or ask Besty." action="See all questions" icon=${false}
      onAsk=${() => nav.replace("/profile/help/all")} />
  </div></section>`;
  return html`<section class=${"screen hp fig" + (ready ? " go" : "")} ref=${root}>
    <${AnswerHead} icon=${x.icon} title=${x.title} sub=${x.sub} onBack=${() => nav.back()} />
    <div class="hp-scroll">
      <div class="hp-abody"><${Blocks} blocks=${x.blocks} />
        <${Feedback} state=${fb === "yes" ? "Yes" : fb === "no" ? "No" : "Ask"} onYes=${() => help.feedback(x.id, "yes")}
          onNo=${() => { help.feedback(x.id, "no"); chat(); }} onChat=${chat} onUndo=${() => help.feedback(x.id, null)} />
      </div>
    </div>
    <${WidgetRoom} />
    <${ChatWidget} ...${w} onOpen=${chat} />
  </section>`;
}

/* ---------- the chat ---------- */

/** the top of the chat (Figma "Help/Chat head"): back, Besty's picture, the name, the dot and Status (Online, or with the dot grey
    when the phone has no connection, Offline) */
export const ChatHead = ({ online = true, status = online ? "Online · replies instantly" : "Offline · waiting for a connection", onBack = noop }) => html`<header class="hp-chead">
  <button class="hm-btn hp-cback" aria-label="Back" onClick=${press(onBack)}>${icon("arrow")}</button>
  <${BestyFace} big />
  <span class="hp-who"><b>Besty</b><span class=${online ? "" : "off"}><i></i>${status}</span></span>
</header>`;

/** Besty's dots while it writes (Figma "Help/Typing") */
export const Typing = () => html`<div class="hp-msg besty" role="status" aria-label="Besty is typing"><${BestyFace} />
  <div class="hp-bub typing"><i></i><i></i><i></i></div></div>`;

/** one turn of the chat (Figma "Help/Bubble", From = Besty | You): the messages one side sent in a row, in one bubble (Besty's with its
    picture); a question Besty found is a card in it, All questions a link; a message of yours that was not sent says so, and a tap sends it again */
export function Bubble({ from = "besty", lines = [{ text: "Hey! I'm Besty 🦊" }, { text: "How can I help? Type your question below 👇" }], onLink = noop, onRetry = noop }) {
  return html`<div class=${"hp-msg " + from}>
    ${from === "besty" && html`<${BestyFace} />`}
    <div class="hp-bub">${lines.map((m) => html`
      ${m.failed ? html`<button class="hm-btn hp-fail" onClick=${press(() => onRetry(m))}><span>${m.text}</span><small>Not sent · Tap to try again</small></button>` : html`<p>${m.text}</p>`}
      ${m.link && m.link !== "all" && BY_ID[m.link] && html`<${FoundCard} icon=${BY_ID[m.link].icon} text=${BY_ID[m.link].q} onOpen=${() => onLink(m.link)} />`}
      ${m.link === "all" && html`<button class="hm-btn hp-alllink" onClick=${press(() => onLink("all"))}>See all questions</button>`}`)}
    </div>
  </div>`;
}

/** where you type (Figma "Help/Composer"): the box (Text, or "Ask Besty anything…") and send, which does nothing while the box is empty;
    under them the room the phone's home bar needs (Home bar: 75, as the tab bar keeps it, or the bar's own height where that is more), so
    send is not where a swipe closes the app. Off while the keyboard is up: it covers the bar */
export function Composer({ value = "", onInput = noop, onSend = noop, at, bar = true }) {
  const can = value.trim().length > 0;
  const grow = (el) => { if (!el) return; el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; };
  useEffect(() => { grow(at && at.current); }, [value]);
  return html`<form class=${"hp-comp" + (bar ? " bar" : "")} onSubmit=${(e) => { e.preventDefault(); if (can) onSend(); }}>
    <textarea ref=${at} rows="1" maxlength=${MAX} enterkeyhint="send" placeholder="Ask Besty anything…" aria-label="Message Besty" value=${value}
      onInput=${(e) => onInput(e.currentTarget.value)}
      onKeyDown=${(e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (can) onSend(); } }}></textarea>
    <button class="hm-btn hp-send" type="submit" aria-label="Send" disabled=${!can}>${icon("send")}</button>
  </form>`;
}

// the log as turns: messages from the same side in a row go in one bubble, as the design draws them; a bubble ends at a question Besty
// found or at See all questions (Figma "Help/Bubble": the words, then the card or the link), so what Besty says after it is a new bubble
export function turns(log) {
  const out = [];
  log.forEach((m, i) => {
    const last = out[out.length - 1];
    const item = { ...m, i };
    if (last && last.from === m.from && !last.lines[last.lines.length - 1].link) last.lines.push(item); else out.push({ from: m.from, lines: [item] });
  });
  return out;
}

/** the chat with Besty: the head, TODAY, the turns and the dots, the box. It keeps to the bottom as messages come (unless the player has
    scrolled up to read), and over a phone's keyboard (the visual viewport) */
export function Chat({ nav, params = {} }) {
  useStore(help);
  const s = help.state, list = useRef(null), box = useRef(null), root = useRef(null);
  const [online, setOnline] = useState(help.online());
  const [keys, setKeys] = useState(false);   // the keyboard is up
  useEffect(() => { help.open({ about: params.id }); }, []);
  // online and offline, as the browser says (and the debug menu's switch)
  useEffect(() => {
    const f = () => setOnline(help.online());
    addEventListener("online", f); addEventListener("offline", f);
    return () => { removeEventListener("online", f); removeEventListener("offline", f); };
  }, []);
  useEffect(() => { setOnline(help.online()); }, [s.offline]);
  // the keyboard: the visual viewport is smaller than the screen by its height
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const f = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      if (root.current) root.current.style.setProperty("--kb", kb + "px");
      setKeys(kb > 0);
      if (kb && list.current) list.current.scrollTop = list.current.scrollHeight;
    };
    vv.addEventListener("resize", f); vv.addEventListener("scroll", f);
    return () => { vv.removeEventListener("resize", f); vv.removeEventListener("scroll", f); };
  }, []);
  // to the bottom on a new message or the dots, unless the player is reading further up; always for their own. Both counted on their
  // own: Besty's message and the end of its dots come in one render, and the message is taller than the dots were
  const count = s.log.length + (s.typing ? 1 : 0), mine = s.log.length && s.log[s.log.length - 1].from === "you";
  const near = useRef(true);
  useEffect(() => {
    const el = list.current;
    if (el && (near.current || mine)) el.scrollTo({ top: el.scrollHeight, behavior: count > 3 ? "smooth" : "auto" });
  }, [s.log.length, s.typing]);
  const onScroll = (e) => { const el = e.currentTarget; near.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120; };
  // where a question of Besty's opens: the answers of the list the chat was opened from
  const open = (id) => {
    const from = nav.path.replace(/\/chat$/, ""), base = from.replace(/\/q\/[^/]+$/, "");
    if (id === "all") { nav.go(base === "/profile/help/all" ? base : "/profile/help/all"); return; }
    const to = base + "/q/" + id;
    if (to === from) nav.back(); else nav.go(to);
  };
  const retry = (m) => { if (!help.retry(m.i)) toast("Still offline. Try again when you're connected"); };
  return html`<section class="screen hp hp-chat fig" ref=${root}>
    <${ChatHead} online=${online} onBack=${() => nav.back()} />
    <div class="hp-log" ref=${list} onScroll=${onScroll} role="log" aria-live="polite">
      <${Day} />
      ${turns(s.log).map((t, k) => html`<${Bubble} key=${k} from=${t.from} lines=${t.lines} onLink=${open} onRetry=${retry} />`)}
      ${s.typing && html`<${Typing} />`}
    </div>
    <${Composer} at=${box} bar=${!keys} value=${s.draft} onInput=${(v) => help.type(v)} onSend=${() => { help.send(); box.current && box.current.focus(); }} />
  </section>`;
}

/* ---------- the debug menu, and the flow the website plays ----------
   The debug dashboard's Help groups: where to start from ("help": the Profile, the Help home, All questions, an answer, the chat, the chat
   as designed), the chat's conversation ("help-chat"), the chat button's option ("help-widget") and an answer's "Did this fix it?"
   ("help-answer"). What it returns is the Help flow of the website's Flows tab (core/embed.js: prototype/webapp.html?flow=help), which
   shows those groups beside the phone, on a player of a week; each state is a frame of Figma's section "Help screens" (STATES).
   main.js calls it once. */
const SCOPE = ["/", ...HELP_ROUTES, ...ANSWER_ROUTES, ...CHAT_ROUTES];
const SCENARIOS = {
  profile: { name: "The Profile", path: "/profile" },
  home: { name: "The Help home", path: "/profile/help" },
  all: { name: "All questions", path: "/profile/help/all" },
  answer: { name: "An answer", path: "/profile/help/q/coins" },
  chat: { name: "Chat with Besty", path: "/profile/chat" },
  designed: { name: "The chat as designed", path: "/profile/chat", run: () => help.sample() },
};

// the messages of the chat as Figma's frames draw them: Besty's hello, the player's words, and what Besty answers to them (core/help.js)
const hello = () => BESTY.hello.map((text) => ({ from: "besty", text }));
const you = (text, more) => ({ from: "you", text, ...more });
const replyTo = (text, step = null) => answer(text, step).lines.map(([text, more]) => ({ from: "besty", text, ...more }));
// an answer's page: a popular question from the Help home, the others from All questions
const answerAt = (id) => (POPULAR.some((x) => x.id === id) ? "/profile/help/q/" : "/profile/help/all/q/") + id;
// the page on top (not the one sliding away under it), once it is drawn
const scrollEnd = () => { const el = onTop(".hp-scroll"); if (el) el.scrollTop = el.scrollHeight; };

export function helpFeature(nav) {
  const idOf = () => { const m = /\/q\/([^/]+)$/.exec(nav.path); return m ? m[1] : null; };
  let scenario = "profile";
  // once nav is somewhere (the Home is reached through history, so it comes a moment later), then f
  const when = (ok, f) => {
    if (ok()) { f(); return; }
    const off = nav.subscribe(() => { if (ok()) { off(); f(); } });
    setTimeout(off, 2000);
  };
  // a path from the Home, as a player gets there (the Profile tab, then its pages); then, once it is drawn, what the state needs of it
  const to = (path, then) => {
    const go = () => { if (path !== "/") nav.go(path); if (then) when(() => nav.path === path, () => setTimeout(then, 80)); };
    if (nav.path === "/") go(); else { nav.home(); when(() => nav.path === "/", go); }
  };
  const start = (id) => { scenario = id; help.reset(true); to(SCENARIOS[id].path); if (SCENARIOS[id].run) SCENARIOS[id].run(); group(); };
  const group = () => {
    const s = help.state;
    debug.set("help", { title: "Help", scope: SCOPE, items: Object.entries(SCENARIOS).map(([id, sc]) => ({
      label: sc.name, pick: !!embed && scenario === id, run: () => start(id) })) });
    debug.set("help-chat", { title: "Chat with Besty", scope: CHAT_ROUTES, items: [
      { label: "As designed (coins missing)", run: () => help.sample() },
      { label: "New conversation", run: () => help.reset() },
      { label: "Besty is typing", pick: s.typing, run: () => help.showTyping() },
      { label: "Offline", pick: s.offline, run: () => help.setOffline(!s.offline) }] });
    debug.set("help-widget", { title: "Chat button", scope: [HELP_ROUTES[2], ...ANSWER_ROUTES], items: [
      { label: "Option 1: fixed", pick: s.widget === "fixed", run: () => help.setWidget("fixed") },
      { label: "Option 2: drag it", pick: s.widget === "drag", run: () => help.setWidget("drag") }] });
    const id = idOf(), fb = id ? s.feedback[id] : undefined;
    debug.set("help-answer", { title: "Did this fix it?", scope: ANSWER_ROUTES, items: [
      { label: "Not answered", pick: !fb, run: () => id && help.feedback(id, null) },
      { label: "YES!", pick: fb === "yes", run: () => id && help.feedback(id, "yes") },
      { label: "NO", pick: fb === "no", run: () => id && help.feedback(id, "no") }] });
  };
  group();
  help.subscribe(group);
  nav.subscribe(group);

  /* the frames of Figma's section "Help screens", for the website's state links (embed's show, ?state=): each id is its frame's name
     ("Profile": profile; "All questions - search “payout”": all-search; "Answer - Face check not working": answer-face; "Chat - from an
     answer's NO": chat-no). The full-length frames are the same pages, scrolled */
  const chat = (log, more) => () => { help.pose({ log, ...more }); to("/profile/chat"); };
  const STATES = {
    profile: () => to("/profile"),
    home: () => to("/profile/help"),
    // Help home - scrolled: the hero stays, the questions under it as far up as they go (88 in Figma's frame of 2337)
    "home-scrolled": () => to("/profile/help", scrollEnd),
    all: () => to("/profile/help/all"),
    "all-search": () => to("/profile/help/all", () => help.find("payout")),
    "all-none": () => to("/profile/help/all", () => help.find("withdraw bitcoin")),   // nothing found
    // chat button dragged (Option 2): on the left, half way down the room it has (Figma's at 22, 1180 of the 2337)
    "all-drag": () => { help.setWidget("drag"); help.place({ side: "left", y: 0.54 }); to("/profile/help/all"); },
    ...Object.fromEntries(Object.keys(BY_ID).map((id) => ["answer-" + id, () => to(answerAt(id))])),
    "answer-yes": () => { help.feedback("coins", "yes"); to(answerAt("coins"), scrollEnd); },   // YES! (Lots of coins, small payout?)
    "answer-no": () => { help.feedback("coins", "no"); to(answerAt("coins"), scrollEnd); },     // NO (the same)
    "answer-gone": () => to("/profile/help/q/gone"),                                            // not here any more
    "chat-hello": chat(hello()),
    "chat-designed": () => { help.sample(); to("/profile/chat"); },                             // as designed (coins missing)
    "chat-typing": chat([...hello(), you("My coins are missing")], { typing: true }),          // Besty is typing
    "chat-found": chat([...hello(), you("How do payouts work?"), ...replyTo("How do payouts work?")]),   // Besty found a question
    "chat-unsure": chat([...hello(), you("Can I play offline?"), ...replyTo("Can I play offline?")]),   // Besty is not sure
    "chat-handed": () => {                                                                       // handed to support
      help.sample();
      const s = help.state;
      help.pose({ log: [...s.log, you(s.draft), ...replyTo(s.draft, s.step)] });
      to("/profile/chat");
    },
    "chat-offline": () => { help.setOffline(true); chat([...hello(), you("My coins are missing", { failed: true })])(); },   // offline (not sent)
    "chat-no": () => { help.feedback("coins", "no"); to(answerAt("coins") + "/chat"); },         // from an answer's NO: Besty knows which
    "chat-search": () => to("/profile/help/all/chat", () => { help.find("withdraw bitcoin"); help.open({ draft: "withdraw bitcoin" }); }),   // from a search (Ask Besty)
    "chat-keyboard": () => to("/profile/chat", () => { const box = onTop(".hp-comp textarea"); if (box) box.focus(); }),   // keyboard open: the phone's own
  };
  const stateId = () => {
    const s = help.state, p = nav.path;
    if (p === "/profile") return "profile";
    if (p === "/profile/help") return "home";
    if (p === "/profile/help/all") return s.query.trim() ? (search(s.query).length ? "all-search" : "all-none") : s.widget === "drag" ? "all-drag" : "all";
    const id = idOf();
    if (id) return !BY_ID[id] ? "answer-gone" : id === "coins" && s.feedback[id] ? "answer-" + s.feedback[id] : "answer-" + id;
    if (!/\/chat$/.test(p)) return null;
    const last = s.log[s.log.length - 1] || {};
    if (s.log.some((m) => m.failed)) return "chat-offline";
    if (s.typing) return "chat-typing";
    if (last.hand) return "chat-handed";
    if (last.link === "all") return "chat-unsure";
    if (s.log.some((m) => m.link)) return "chat-found";
    if (s.step === "restart") return "chat-designed";
    if (s.seen) return "chat-no";
    if (s.draft && p.startsWith("/profile/help/all/")) return "chat-search";
    return s.log.length === BESTY.hello.length ? "chat-hello" : null;
  };
  return {
    id: "help", name: "Help",
    machine: {
      start: (id = "profile") => { if (!SCENARIOS[id]) throw new Error(id); start(id); },
      show: (id) => { if (!STATES[id]) return false; STATES[id](); return true; },
      stateId,
      subscribe: (f) => { const a = help.subscribe(f), b = nav.subscribe(f); return () => { a(); b(); }; },
    },
    scenario: () => scenario,
    setup: () => { become("week"); help.reset(true); },
    story: () => helpStory(nav),
  };
}

/* ---------- Play: the story, tapped through ----------
   What a player would tap now, for the website's web-app page (core/embed.js; tools/src/kit.js taps it): a control, null to wait, or
   "done". From the Profile: Need a hand? Ask Besty, the Help home, the first question (Lots of coins, small payout?), YES! and the happy
   fox, Change answer, NO: the chat, where Besty knows which answer did not help, and the designed conversation typed in (coins missing,
   Solitaire, restarted but still missing) until Besty hands it to the support team; back to the answer (the sad fox), back to the Help
   home, See all questions, a search for "payout" (three questions), cleared, then "withdraw bitcoin" (nothing found) and Ask Besty: the
   chat with those words in the box, sent, and Besty not sure, with All questions. From another start it picks up at that point. */
const SAY = ["Hi! I haven't received my coins after playing a game.", "Solitaire", "Yes, but my coins are still missing"];

function helpStory(nav) {
  const q = onTop;
  const waits = {};
  let here = null;           // the path the story is on: its waits start again on each new one
  let read = false;          // an answer has been read: the Help home's next tap is See all questions
  let yes = false;           // YES! has been tapped once (then Change answer, then NO)
  let searched = false;      // All questions: "payout" searched (and cleared)
  // the chat: words already in the box when it opened (sent as they are); how long the conversation was then (it is kept between visits:
  // what Besty said on an earlier one does not count) and how many messages of the player's it had
  let given = false, from = 0, base = 0;
  const typer = { key: null, n: 0 };
  // true once ms have passed since this wait (by its name) began, on this page
  const after = (name, ms) => { const now = Date.now(); waits[name] = waits[name] || now; return now - waits[name] >= ms; };
  // a few more letters each call (every 300 ms), as a player types; true once the words are all there
  const typeOut = (key, text, set) => {
    if (typer.key !== key) { typer.key = key; typer.n = 0; }
    if (typer.n >= text.length) return true;
    typer.n = Math.min(text.length, typer.n + 4);
    set(text.slice(0, typer.n));
    return false;
  };
  const mine = (s) => s.log.filter((m) => m.from === "you").length;
  return () => {
    const s = help.state, p = nav.path;
    if (p !== here) {
      here = p;
      for (const k in waits) delete waits[k];
      if (/\/chat$/.test(p)) { given = !!s.draft.trim(); from = s.log.length; base = mine(s); }
    }
    if (s.typing) return null;
    if (p === "/") return q('.hm-tabs [data-tab="profile"]');   // the Home as it looks today: its Profile tab
    if (p === "/profile") return after("look", 1200) ? q(".hp-pcard.ask") : null;
    if (p === "/profile/help") return read ? (after("back", 900) ? q(".hp-more") : null) : (after("look", 1200) ? q(".hp-q") : null);
    if (/\/q\/[^/]+$/.test(p)) {
      read = true;
      const fb = s.feedback[p.split("/").pop()];
      if (fb === "no") return after("sorry", 1500) ? q(".hp-back") : null;
      if (fb === "yes") return after("thanks", 1800) ? q(".hp-undo") : null;
      if (!yes) { if (!after("read", 1500)) return null; yes = true; return q(".hp-fb .yes"); }
      return after("again", 900) ? q(".hp-fb .no") : null;
    }
    if (p === "/profile/help/all") {
      if (!searched) {
        if (!after("look", 1000) || !typeOut("payout", "payout", (t) => help.find(t)) || !after("results", 1800)) return null;
        searched = true;
        return q(".hp-clear");
      }
      if (!typeOut("bitcoin", "withdraw bitcoin", (t) => help.find(t))) return null;
      return after("none", 1300) ? q(".hp-none .hp-go") : null;
    }
    if (/\/chat$/.test(p)) {
      const last = s.log.length > from ? s.log[s.log.length - 1] : {};
      if (last.hand) return after("handed", 2200) ? q(".hp-cback") : null;
      if (last.link === "all") return after("unsure", 2500) ? "done" : null;
      if (given) { if (!after("given", 1200)) return null; given = false; return q(".hp-send"); }
      const k = mine(s) - base;
      if (k >= SAY.length || !typeOut(p + k, SAY[k], (t) => help.type(t))) return null;
      return after("send" + k, 500) ? q(".hp-send") : null;
    }
    return q(".scr-back");
  };
}
