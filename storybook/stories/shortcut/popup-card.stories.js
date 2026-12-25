import { html } from "../../../app/vendor/htm-preact.js";
import { ShortcutPopupCard, MissionPopup } from "../../../app/src/screens/bonuses.js";
import { docs } from "../figma.js";

export default {
  title: "Shortcut/Popup card",
  parameters: {
    ...docs(
      "The card of a mission's Congrats!, with the heap of coins. Under it, the whole popup: what the mission pays counts up; Get double plays a rewarded video for twice that, Claim takes it as it is, and the coins fly to the balance.",
      "Shortcut/Popup card",
    ),
    screen: "tp xp-pop",
    stage: { w: 956, h: 1406 },
  },
  argTypes: { pay: { name: "Pay", control: "number", description: "On the popup" } },
  args: { pay: 1000 },
  render: () => html`<${ShortcutPopupCard} />`,
};

export const Card = {};
export const Congrats = { name: "Mission complete", parameters: { stage: { w: 1080, h: 2400, dim: true } }, render: ({ pay }) => html`<${MissionPopup} pay=${pay} />` };
