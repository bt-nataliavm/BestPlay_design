import { html } from "../../../app/vendor/htm-preact.js";
import { DrawStep } from "../../../app/src/screens/lucky-draw.js";
import { docs } from "../figma.js";

export default {
  title: "Lucky Draw/Step",
  parameters: {
    ...docs(
      "One of How it works' three steps: earn coins, earn tickets, earn prizes.",
      "Lucky Draw/Step",
    ),
    screen: "lk",
    stage: { w: 340, h: 360 },
  },
  argTypes: { step: { name: "Step", control: "inline-radio", options: ["Coins", "Tickets", "Prizes"] } },
  args: { step: "Coins" },
  render: (a) => html`<ul class="sb-list"><${DrawStep} ...${a} /></ul>`,
};

export const Coins = {};
export const Tickets = { args: { step: "Tickets" } };
export const Prizes = { args: { step: "Prizes" } };
