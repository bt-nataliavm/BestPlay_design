import { html } from "../../../app/vendor/htm-preact.js";
import { RateSheet } from "../../../app/src/screens/bonuses.js";
import { docs } from "../figma.js";

export default {
  title: "Rate us/Sheet",
  parameters: {
    ...docs(
      "Rate us, from the Profile's settings: the stars to tap (Stars); one to three open the chat with Besty, four or five the thanks and the store (Thank you).",
      "Rate us/Sheet",
    ),
    screen: "tp xp-pop",
    stage: { w: 1080, h: 1130, dim: true },
  },
  argTypes: { state: { name: "State", control: "inline-radio", options: ["Stars", "Thank you"] }, stars: { name: "Stars given", control: { type: "range", min: 0, max: 5 } } },
  args: { state: "Stars", stars: 0 },
  render: ({ state, stars }) => html`<div class="tp-pop on" style="position:absolute;background:none;backdrop-filter:none"><${RateSheet} thanks=${state === "Thank you"} stars=${stars} /></div>`,
};

export const Stars = {};
export const ThankYou = { name: "Thank you", args: { state: "Thank you", stars: 5 } };
