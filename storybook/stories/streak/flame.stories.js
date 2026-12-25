import { html } from "../../../app/vendor/htm-preact.js";
import { Flame, StreakPopup } from "../../../app/src/screens/bonuses.js";
import { docs } from "../figma.js";

export default {
  title: "Streak/Flame",
  parameters: {
    ...docs(
      "The Bonus streak's flame with the day in it, floating. Under it, the whole screen, opened by the streak on the Home: the longest streak, the day, what it pays (coins, or cash on days 3 and 7), and Claim! after a rewarded video.",
      "Streak/Flame",
    ),
    screen: "tp xp-pop",
    stage: { w: 760, h: 772, dim: true },
  },
  argTypes: { day: { name: "Day", control: "text" } },
  args: { day: "2" },
  render: (a) => html`<${Flame} ...${a} />`,
};

export const Default = {};
export const Screen = { name: "Bonus streak", parameters: { stage: { w: 1080, h: 2400 } }, render: ({ day }) => html`<div class="tp-pop on bo-blue xp-pop"></div><${StreakPopup} day=${day} />` };
export const Cash = { name: "Bonus streak, a cash day", parameters: { stage: { w: 1080, h: 2400 } }, args: { day: "7" }, render: ({ day }) => html`<div class="tp-pop on bo-blue xp-pop"></div><${StreakPopup} day=${day} />` };
