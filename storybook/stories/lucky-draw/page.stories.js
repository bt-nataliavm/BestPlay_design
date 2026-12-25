import { html } from "../../../app/vendor/htm-preact.js";
import { LuckyDraw } from "../../../app/src/screens/lucky-draw.js";
import { docs } from "../figma.js";

const nav = { go() {}, back() {}, replace() {}, home() {} };

export default {
  title: "Lucky Draw/Page",
  parameters: {
    ...docs(
      "The Lucky Draw's page, as the Events July card opens it: the head, the prizes (swiped across), How it works, Buy tickets and the T&C, over the tabs. In the app Buy tickets opens its popup.",
      "Lucky Draw/Page",
    ),
    
    frame: "screen",
    ratio: 2400 / 1080,
  },
  argTypes: {},
  args: {  },
  render: () => html`<${LuckyDraw} nav=${nav} />`,
};

export const Default = {};
