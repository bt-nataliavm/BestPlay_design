import { html } from "../../../app/vendor/htm-preact.js";
import { DoubleTimer } from "../../../app/src/screens/bonuses.js";
import { docs } from "../figma.js";

export default {
  title: "Double coins/Timer",
  parameters: {
    ...docs(
      "How long 2X Coins still runs, on its card.",
      "Double coins/Timer",
    ),
    screen: "tp xp-pop",
    stage: { w: 497, h: 127 },
  },
  argTypes: { time: { name: "Time", control: "text" } },
  args: { time: "23:59:59" },
  render: (a) => html`<${DoubleTimer} ...${a} />`,
};

export const Default = {};
