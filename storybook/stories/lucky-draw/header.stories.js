import { html } from "../../../app/vendor/htm-preact.js";
import { DrawHeader } from "../../../app/src/screens/lucky-draw.js";
import { docs } from "../figma.js";

export default {
  title: "Lucky Draw/Header",
  parameters: {
    ...docs(
      "The Lucky Draw page's head: the big ticket and the logo on the purple sky, the month, when the winners are drawn, and the player's tickets (Owned), which land with a bump when they grow.",
      "Lucky Draw/Header",
    ),
    screen: "lk",
    stage: { w: 1080, h: 668 },
  },
  argTypes: { month: { name: "Month", control: "text" }, time: { name: "Time", control: "text" }, tickets: { name: "Tickets", control: "text" }, owned: { name: "Owned", control: "boolean" } },
  args: { month: "July", time: "04:15:25", tickets: "x2", owned: true },
  render: (a) => html`<${DrawHeader} ...${a} />`,
};

export const Default = {};
export const NoTickets = { name: "No tickets yet", args: { owned: false } };
