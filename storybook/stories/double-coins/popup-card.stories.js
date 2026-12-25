import { html } from "../../../app/vendor/htm-preact.js";
import { DoubleCard, DoublePopup } from "../../../app/src/screens/bonuses.js";
import { docs } from "../figma.js";

export default {
  title: "Double coins/Popup card",
  parameters: {
    ...docs(
      "2X Coins' card, opened by Double Your Coins on the Home: the fox behind it, 2X COINS and the timer over the white hill. Under it, its three screens: Start (a rewarded video starts 24 hours of double coins), Active, and Earned (what the games paid, struck out, and twice that, counting up).",
      "Double coins/Popup card",
    ),
    screen: "tp xp-pop",
    stage: { w: 1080, h: 2100, dim: true },
  },
  argTypes: { eyebrow: { name: "Eyebrow", control: "text" }, time: { name: "Time", control: "text" } },
  args: { eyebrow: "LIMITED EVENT", time: "23:59:59" },
  render: (a) => html`<${DoubleCard} ...${a} x=${62} y=${640} />`,
};

export const Card = {};
const screen = { parameters: { stage: { w: 1080, h: 2400, dim: true } } };
export const Start = { ...screen, name: "1 Start", render: () => html`<${DoublePopup} state="start" />` };
export const Active = { ...screen, name: "2 Active", render: ({ time }) => html`<${DoublePopup} state="active" time=${time} />` };
export const Earned = { ...screen, name: "3 Earned", render: () => html`<${DoublePopup} state="earned" time="21:14:08" />` };
