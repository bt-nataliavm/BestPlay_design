import { html } from "../../../app/vendor/htm-preact.js";
import { Mission } from "../../../app/src/screens/bonuses.js";
import { docs } from "../figma.js";

export default {
  title: "Shortcut/Mission",
  parameters: {
    ...docs(
      "A mission of Shortcut to big money!: what it pays, what it asks, and Go!, Claim! or Claimed! (Figma's Button and Claimed).",
      "Shortcut/Mission",
    ),
    
    stage: { w: 964, h: 140 },
  },
  argTypes: { pay: { name: "Pay", control: "text" }, mission: { name: "Mission", control: "text" }, state: { name: "State", control: "inline-radio", options: ["go", "claim", "claimed"], description: "Button (Go! or Claim!) and Claimed in Figma" } },
  args: { pay: "1,000", mission: "Win 1 regular level", state: "go" },
  render: (a) => html`<div class="bo-card" style="width:auto;height:100%;border-radius:0;overflow:visible;background:none"><ul class="sb-list"><${Mission} ...${a} /></ul></div>`,
};

export const Go = {};
export const Claim = { args: { state: "claim" } };
export const Claimed = { args: { state: "claimed", pay: "500", mission: "Collect the welcome bonus" } };
