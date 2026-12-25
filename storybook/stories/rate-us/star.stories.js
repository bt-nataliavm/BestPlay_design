import { html } from "../../../app/vendor/htm-preact.js";
import { Star } from "../../../app/src/screens/bonuses.js";
import { docs } from "../figma.js";

export default {
  title: "Rate us/Star",
  parameters: {
    ...docs(
      "A star of Rate us: outlined, or yellow once it is given (On).",
      "Rate us/Star",
    ),
    
    stage: { w: 140, h: 134 },
  },
  argTypes: { on: { name: "On", control: "boolean" } },
  args: { on: false },
  render: (a) => html`<${Star} ...${a} />`,
};

export const Off = {};
export const On = { args: { on: true } };
