import { html } from "../../../app/vendor/htm-preact.js";
import { DrawCoins } from "../../../app/src/screens/lucky-draw.js";
import { docs } from "../figma.js";

export default {
  title: "Lucky Draw/Coins",
  parameters: {
    ...docs(
      "The player's game coins over the Lucky Draw's popups; what the tickets cost under them once they are bought (Show spent).",
      "Lucky Draw/Coins",
    ),
    screen: "tp xp-pop",
    stage: { w: 477, h: 240, dim: true },
  },
  argTypes: { coins: { name: "Coins", control: "text" }, spent: { name: "Spent", control: "text" }, showSpent: { name: "Show spent", control: "boolean" } },
  args: { coins: "5,900,378", spent: "-500,000", showSpent: false },
  render: (a) => html`<${DrawCoins} ...${a} />`,
};

export const Default = {};
export const Spent = { args: { coins: "5,400,378", showSpent: true } };
