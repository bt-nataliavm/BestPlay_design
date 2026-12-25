import { html } from "../../../app/vendor/htm-preact.js";
import { PrizeCard } from "../../../app/src/screens/lucky-draw.js";
import { docs } from "../figma.js";

export default {
  title: "Lucky Draw/Prize card",
  parameters: {
    ...docs(
      "A prize of the draw: its picture, its name, and how many there are when they are few (Limited, Count).",
      "Lucky Draw/Prize card",
    ),
    screen: "lk",
    stage: { w: 364, h: 549 },
  },
  argTypes: { prize: { name: "Prize", control: "inline-radio", options: ["iPhone", "Cash", "MacBook"] }, count: { name: "Count", control: "text" }, limited: { name: "Limited", control: "boolean" } },
  args: { prize: "iPhone", count: "x1", limited: true },
  render: (a) => html`<ul class="sb-list"><${PrizeCard} ...${a} /></ul>`,
};

export const IPhone = { name: "iPhone" };
export const Cash = { args: { prize: "Cash", limited: false } };
export const MacBook = { args: { prize: "MacBook" } };
