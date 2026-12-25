import { html } from "../../../app/vendor/htm-preact.js";
import { DrawCard, BuyPopup, PurchasedPopup, WonPopup, PrizePopup } from "../../../app/src/screens/lucky-draw.js";
import { docs } from "../figma.js";

export default {
  title: "Lucky Draw/Popup card",
  parameters: {
    ...docs(
      "The purple card the Lucky Draw's popups sit on, with the ticket and the logo over its top (Logo). Under it, the four popups it carries, each its Figma screen: Buy tickets, You purchased!, You won a prize! and The prize. In the app they grow in, the coins count down, the gift floats and the prize comes up out of the open box.",
      "Lucky Draw/Popup card",
    ),
    screen: "tp xp-pop",
    stage: { w: 1080, h: 1700 },
  },
  argTypes: { logo: { name: "Logo", control: "boolean" } },
  args: { logo: true },
  render: ({ logo }) => html`<${DrawCard} logo=${logo} x=${62} y=${240} />`,
};

export const Card = {};
const screen = { parameters: { stage: { w: 1080, h: 2400, dim: true } }, argTypes: { logo: { table: { disable: true } } } };
export const Buy = { ...screen, name: "2 Buy tickets", render: () => html`<${BuyPopup} />` };
export const Purchased = { ...screen, name: "3 You purchased", render: () => html`<${PurchasedPopup} />` };
export const Won = { ...screen, name: "4 You won a prize", render: () => html`<${WonPopup} />` };
export const Prize = { ...screen, name: "5 The prize", render: () => html`<${PrizePopup} />` };
