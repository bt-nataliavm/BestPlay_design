import { html } from "../../../app/vendor/htm-preact.js";
import { ShortcutCard } from "../../../app/src/screens/bonuses.js";
import { docs } from "../figma.js";

export default {
  title: "Shortcut/Card",
  parameters: {
    ...docs(
      "Shortcut to big money! on the Home, once the onboarding's card has gone: a tap on its head opens its missions under it and closes them. The bar fills a third with each mission claimed (Bar glow), its three states none, a few and all done.",
      "Shortcut/Card",
    ),
    
    stage: { w: 1038, h: 849 },
  },
  argTypes: { state: { name: "State", control: "inline-radio", options: ["Closed", "Open"] }, time: { name: "Time", control: "text" }, claimed: { name: "Claimed", control: { type: "range", min: 0, max: 3 } } },
  args: { state: "Closed", time: "3d 8h 48m", claimed: 1 },
  render: ({ state, time, claimed }) => html`<${ShortcutCard} open=${state === "Open"} time=${time} missions=${[0, 1, 2].map((i) => (i < claimed ? "claimed" : i === claimed ? "claim" : "go"))} />`,
};

export const Closed = {};
export const None = { name: "Open, none done", args: { state: "Open", claimed: 0 } };
export const Few = { name: "Open, one done", args: { state: "Open" } };
export const All = { name: "Open, all done", args: { state: "Open", claimed: 3 } };
