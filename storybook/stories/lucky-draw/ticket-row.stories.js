import { html } from "../../../app/vendor/htm-preact.js";
import { TicketRow } from "../../../app/src/screens/lucky-draw.js";
import { docs } from "../figma.js";

export default {
  title: "Lucky Draw/Ticket row",
  parameters: {
    ...docs(
      "A pack of tickets on Buy tickets: how many, and what they cost in coins. Selected: outlined, its price in pink. Not enough: the player's coins do not buy it, so it cannot be picked.",
      "Lucky Draw/Ticket row",
    ),
    screen: "tp xp-pop",
    stage: { w: 878, h: 228 },
  },
  argTypes: { tickets: { name: "Tickets", control: "inline-radio", options: [1, 5, 20, 100] }, selected: { name: "Selected", control: "boolean" }, notEnough: { name: "Not enough", control: "boolean" } },
  args: { tickets: 5, selected: false, notEnough: false },
  render: (a) => html`<${TicketRow} ...${a} />`,
};

export const Default = {};
export const Selected = { args: { selected: true } };
export const NotEnough = { name: "Not enough coins", args: { tickets: 100, notEnough: true } };
