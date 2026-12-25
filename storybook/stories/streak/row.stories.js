import { html } from "../../../app/vendor/htm-preact.js";
import { StreakRow } from "../../../app/src/screens/bonuses.js";
import { docs } from "../figma.js";

export default {
  title: "Streak/Row",
  parameters: {
    ...docs(
      "The Bonus streak on the Home: the flame on the last day claimed, the bar up to it, CLAIM! on the next one, and what each day after pays (coins, or cash on days 3 and 7). A tap opens the day's claim; claimed, a tap goes on to the next day, and after day 7 a new week starts.",
      "Streak/Row",
    ),
    stage: { w: 1051, h: 228 },
  },
  argTypes: { days: { name: "Days", control: { type: "range", min: 0, max: 7 } }, claim: { name: "Claim", control: "boolean" }, time: { name: "Time", control: "text" } },
  args: { days: 1, claim: true, time: "23h 45m" },
  render: (a) => html`<${StreakRow} ...${a} />`,
};

export const Default = {};
export const NewWeek = { name: "None claimed", args: { days: 0 } };
export const Few = { name: "3 claimed, next one tomorrow", args: { days: 3, claim: false } };
export const LastDay = { name: "Day 7 to claim", args: { days: 6 } };
export const All = { name: "All 7 claimed", args: { days: 7, claim: false } };
