/* Every story is drawn the way the app draws it: the app's stylesheets, its fonts (preview-head.html), and the component rendered by the
   app's own Preact (app/vendor/htm-preact.js) inside a Home frame, a .screen.home as wide as the toolbar's Width says. There --u is one
   Figma pixel, as in the app, and the Home's colours are set. A story returns an html`` template (a component with its props); a part
   that the app places with Figma numbers (.f, .t) gets a stage of its Figma size (parameters.stage = { w, h }), on the purple card when
   it sits on one in the app (stage.card), or on the dim when it sits over the dimmed Home, as the Cash Roulette's do (stage.dim). A part of Events or the Leaderboard adds its screen's classes to the frame (parameters.screen,
   e.g. "ev fig"), for their colours. A part drawn in points (the toast, Back) is on a 393 pt sheet (parameters.points = { w }, its width
   in points): it is scaled to the frame's width, as the app scales it to the screen. */
import { html, render } from "../../app/vendor/htm-preact.js";
import "../../design-system/tokens.css";
import "../../app/palette.css";
import "../../app/styles.css";
import "../../app/home.css";
import "../../app/events.css";
import "../../app/leaders.css";
import "../../app/trove.css";
import "../../app/tasks.css";
import "../../app/onboarding.css";
import "../../app/first-cash.css";
import "../../app/referral.css";
import "../../app/roulette.css";
import "../../app/help.css";
import "../../app/banner.css";
import "../../app/lucky-draw.css";
import "../../app/bonuses.css";
import "../../app/motion.css";
import "./storybook.css";

const WIDTH = { phone: 412, half: 537, figma: 1074 };
const live = new Set();

function mount(vnode, ctx) {
  // a story that is gone from the page is unmounted, so its timers stop
  for (const el of live) if (!el.isConnected) { render(null, el); live.delete(el); }
  const P = ctx.parameters, st = P.stage, pt = P.points, W = WIDTH[ctx.globals.width] || WIDTH.phone;
  const el = document.createElement("section");
  el.className = "screen home sb-frame" + (P.screen ? " " + P.screen : "") + (P.frame === "screen" ? " sb-screen" : "");
  el.style.width = W + "px";
  if (P.frame === "screen") el.style.height = Math.round(W * (P.ratio || 2.18)) + "px";
  const inner = st && st.card ? html`<div class="ob-card" style=${`--ch:${st.h}`}>${vnode}</div>` : vnode;
  render(pt ? html`<div class="sb-co" style=${`width:${pt.w}px;zoom:${W / 393}`}>${vnode}</div>`
    : st ? html`<div class=${"sb-stage" + (st.dim ? " sb-dim" : "")} style=${`--sw:${st.w};--sh:${st.h}`}>${inner}</div>` : inner, el);
  live.add(el);
  return el;
}

// every component gets a Docs page: what it is, its Figma link and properties, where it lives in the app, then its stories
export const tags = ["autodocs"];

export const decorators = [(Story, ctx) => mount(Story(), ctx)];

export const globalTypes = {
  width: {
    description: "How wide the screen is: as on a phone, or Figma's pixels at half or full size",
    toolbar: {
      title: "Width", icon: "mobile", dynamicTitle: true,
      items: [
        { value: "phone", title: "Phone, 412 px wide" },
        { value: "half", title: "Half of Figma, 537 px" },
        { value: "figma", title: "Figma 1:1, 1074 px" },
      ],
    },
  },
};
export const initialGlobals = { width: "phone" };

export const parameters = {
  layout: "centered",
  controls: { expanded: true, sort: "none" },
  docs: { toc: true },
  options: {
    storySort: { order: ["Introduction", "Rules", "Foundations", ["Colours", "Type", "Units and placing"], "Shared", "Current UI", "Events", "Leaderboard", "Lucky Draw", "Double coins", "Streak", "Shortcut", "Rate us", "Trove", "Tasks", "Money Safe", "Onboarding", "First cash out", "Roulette", "Referral", "Cash out", "Help", "Banner"] },
  },
};
