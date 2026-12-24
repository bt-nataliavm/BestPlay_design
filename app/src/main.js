/* The app starts here: the screens and their routes, the debug dashboard on top, the features, the updates, and the end of the launch
   animation. To add a screen: write it in screens/, add a route here, and link to it with nav.go("/path"). The debug dashboard
   (core/debug.js) shows what is open: each feature puts its groups in with debug.set, from its own screens' module. */
import { html, render } from "../vendor/htm-preact.js";
import { createNav } from "./core/nav.js";
import { DebugLayer } from "./core/debug.js";
import { embed, startEmbed } from "./core/embed.js";
import { startUpdates } from "./core/update.js";
import { startFit } from "./core/fit.js";
import { reducedMotion, holdFullScreen } from "./core/platform.js";
import { Home, homeFeature } from "./screens/home.js";
import { Events } from "./screens/events.js";
import { Leaders } from "./screens/leaders.js";
import { Trove, TroveRewards, troveFeature } from "./screens/trove.js";
import { TroveLayer } from "./screens/trove-popups.js";
import { Tasks, Safe, tasksFeature } from "./screens/tasks.js";
import { cashoutFeature } from "./screens/cashout-ui.js";
import { firstCashFeature } from "./screens/first-cash-ui.js";
import { rouletteFeature } from "./screens/roulette-ui.js";
import { ReferralHub, ReferralPass, ReferralWelcome, ReferralLayer, referralFeature } from "./screens/referral-ui.js";
import { Profile, HelpHome, AllQuestions, Answer, Chat, helpFeature, HELP_ROUTES, ANSWER_ROUTES, CHAT_ROUTES } from "./screens/help-ui.js";
import { Buddy, buddyFeature } from "./screens/buddy.js";
import { StickerHome, StickerTrove, stickerFeature } from "./screens/sticker-ui.js";

// Events and the Leaderboard open over the Home (its tabs), so back from either is the Home; the Treasure Trove opens over Events (its
// August card) and over the Home (its popups' Go to Event), and its Previous rewards over it. Tasks (#/tasks) and the Money Safe (#/safe)
// are popups over the Home (pop: core/nav.js), opened by the Mission Board's Best Maker and Cash Rewards on today's Home (their tiles on the new Home are in Figma only).
// The referral program's pages are stacked as they are reached: Home, the invite hub, then a friend's page or the welcome bonus.
// The Profile opens over the Home (its tab), Help over the Profile: the Help home, All questions over it, an answer over any of the three
// (the Profile's Learn card opens one straight away), and the chat with Besty over any of those (screens/help-ui.js). Sprout, the buddy
// (#/buddy), is a popup over the Home, opened from the debug menu's Sprout group (screens/buddy.js). The Sticker look (#/sticker) is another
// style to try, a Home of its own (home: no Back in it) with its popups and its event, from the debug menu's Sticker look (screens/sticker-ui.js).
const routes = [
  { pattern: "/", screen: Home },
  { pattern: "/events", screen: Events },
  { pattern: "/events/trove", screen: Trove },
  { pattern: "/trove", screen: Trove },   // the same page from the Home's popups: back is the Home
  { pattern: "/events/trove/rewards", screen: TroveRewards },   // the winners of the event before, from the page's See previous rewards
  { pattern: "/trove/rewards", screen: TroveRewards },
  { pattern: "/leaders", screen: Leaders },
  { pattern: "/tasks", screen: Tasks, pop: true },
  { pattern: "/safe", screen: Safe, pop: true },
  { pattern: "/buddy", screen: Buddy, pop: true },
  { pattern: "/sticker", screen: StickerHome, home: true },
  { pattern: "/sticker/trove", screen: StickerTrove },
  { pattern: "/referral", screen: ReferralHub },
  { pattern: "/referral/friend/:n", screen: ReferralPass },
  { pattern: "/referral/welcome", screen: ReferralWelcome },
  { pattern: "/profile", screen: Profile },
  ...HELP_ROUTES.slice(1).map((pattern) => ({ pattern, screen: pattern.endsWith("/all") ? AllQuestions : HelpHome })),
  ...ANSWER_ROUTES.map((pattern) => ({ pattern, screen: Answer })),
  ...CHAT_ROUTES.map((pattern) => ({ pattern, screen: Chat })),
];

const nav = createNav(document.getElementById("layers"), routes);
const overlay = document.getElementById("overlay");
render(html`<${DebugLayer} nav=${nav} />`, overlay);

// The Treasure Trove's popups and its claim (screens/trove-popups.js) go over every screen too, the same way.
const tpHost = Object.assign(document.createElement("div"), { className: "tpx tp" });
overlay.appendChild(tpHost);
render(html`<${TroveLayer} nav=${nav} />`, tpHost);

// The referral program's layer (the share sheet, the popups, the notification) goes over every screen. It is added after the debug
// dashboard is drawn, because drawing into #overlay clears whatever else is in it.
const rfHost = Object.assign(document.createElement("div"), { className: "rfx" });
overlay.appendChild(rfHost);
render(html`<${ReferralLayer} nav=${nav} />`, rfHost);

// Each feature puts its groups in the debug dashboard (core/debug.js) and keeps them up to date, next to its own screens; a flow the
// website's web-app page runs also says how (core/embed.js). To add one: write its feature(nav) beside its screens and list it here.
const flows = [homeFeature, firstCashFeature, cashoutFeature, tasksFeature, referralFeature, rouletteFeature, troveFeature, helpFeature, buddyFeature, stickerFeature].map((feature) => feature(nav)).filter(Boolean);

holdFullScreen(document.getElementById("app"));
startFit(document.getElementById("app"));   // a text too long for its box takes a smaller size of its scale
if (!embed) startUpdates();   // framed by the website, an update must not reload the frame

// The launch animation (index.html, styles.css) plays for about 1.2 s from the first paint. Home is already there underneath; when the
// animation has had its time the splash fades out and Home's parts rise in (#app.launched). A slow start only shortens the wait.
const SPLASH_MS = embed ? 0 : reducedMotion() ? 450 : 1300;
const painted = performance.getEntriesByType("paint").map((e) => e.startTime).filter(Boolean);
const since = painted.length ? Math.min(...painted) : performance.now();   // not painted yet (rare): it plays in full from now
setTimeout(() => {
  document.getElementById("app").classList.add("launched");
  const splash = document.getElementById("splash");
  if (splash) { splash.classList.add("gone"); setTimeout(() => splash.remove(), 450); }
}, Math.max(0, SPLASH_MS - (performance.now() - since)));
// framed by the website's web-app page (core/embed.js): a flow, on the Home, with its part of the debug menu beside the phone
if (embed) startEmbed(flows, nav);
