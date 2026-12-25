# Rules for the design system

These are the rules for the BestPlay app's components: how a component is made in Figma, how the app draws it, and how it gets a page
in the Storybook. A new component follows them. This file is the one source: the Storybook's **Rules** page shows it, and `CLAUDE.md`
and `design-system/figma-home/README.md` point to it.

## Where things live

| What | Where | What it holds |
|---|---|---|
| **Figma** | file `xx3Wl01iiG5MWSoqtC0vz8`, page "Home · Components and screen" (the Cash Roulette on its own page, "Home - Roulette", the Profile and the Help on "Home - Help", the new first cash out on "Home - First cash out new", and the onboarding and the first cash out as the app shows them now on "Home - First cash out current", the Lucky Draw on "Home - Lucky Draw", and 2X Coins, the Bonus streak, Shortcut to big money! and Rate us on "Home - Bonuses") | the design: components in sections per feature, screens built from their instances, the palette (the colour variables) and the text styles |
| **The app** | `app/` | the same components as code: one function per Figma component, with the same properties |
| **The Storybook** | `storybook/` | one page per component, drawn by the app's own code, with its Figma link, its properties and where it lives in the app |
| **The snapshot** | `design-system/figma-home/snapshot.json` | the last read of the Figma file: each component's id, properties and layers, and a `code` line saying where it is in the app |

Figma is where a design changes. The app follows it, and the Storybook shows what the app draws, so it cannot drift from the app.

## Figma: components

- **One component per thing**, with **properties** for what changes: a boolean for something that turns on or off (a check mark, a
  bar), a text property for words and numbers. A **variant** only where the layout itself changes (text moves, a different
  arrangement). Never a variant per state when only a layer shows or hides: `Tasks/Header` has `Task 1` to `Task 5` booleans, not five
  variants.
- **Small nested components** for what varies in a small part of a big one, exposed on the instance (`Money Safe/Gem bar` inside
  `Money Safe/Header`), so the big component is not copied once per state.
- **A progress bar** is one component per feature (`Tasks/Progress bar`, `Money Safe/Progress bar`, `Home/Progress bar`,
  `Trove/Progress bar`, `Roulette/Progress bar`, `Double coins/Progress bar`, `Watch & Earn/Progress bar`, `Referral/Progress bar`) with two parts, `Part=Track` and `Part=Fill`. Each colour lives once, on its part. Place a Track at full
  length and a Fill resized to the progress; never recolour an instance (an override stops it following).
- **Shared things are one component**, an instance wherever they appear, edited once. The event's title and timer are `Trove/Title`
  and its emerald bar `Trove/Emerald bar`, used by the Home event banner, the Events August card and the Trove header (the title also on the current Home's event head, `Current UI/Event head`; the bar also on
  the event's popups; `TroveTitle` in `app/src/ui/trove-title.js`, `EmeraldBar` in `app/src/ui/emerald-bar.js`); the share block is
  `Trove/Share block` on the Trove page, Keep Going! and You won! (`ShareBlock` in `app/src/screens/trove.js`), moved to fit each,
  never redrawn; the tab bar is one set for the Home, Events, the Leaderboard and the Profile. A property of the shared part stays on it (the banner's `Time` is on its `Trove/Title`), not copied onto the big one.

## Figma: screens and states

- Screens are built **only from instances** of the components.
- **Don't put auto layout on everything**, only where it is needed. The Home screen needs it: it is a vertical auto layout, each
  section in a full-width row frame (its gap above as top padding, its left offset as left padding; cards side by side in one row with
  their gap), the tab bar absolute at the bottom, so hiding a section moves everything under it, as the app's scroll does (hiding
  Convert sooner pulls the rest up). Popups don't use it, nor does anything whose parts stay where they are: place them where the
  design has them. Never add auto layout by default, or wrap a layer in a frame just to give it one.
- **A full length reuses the screen:** when a screen also has a full-length frame (the whole scroll), the page is one component and
  both frames are instances of it ("Home screen - full length" is the `Home/Page` that the Home screens show, hugging its height), so a
  position is edited once and both follow; every frame that shows a page is an instance of it (the Treasure Trove flow's page frames
  are `Trove/Page`, its `Share` row on once qualified). Where a top strip and tabs stay put over the scroll, the page is what
  scrolls and a screen component holds it under them (`Home/Page` in `Home/Screen`): "Home screen" and
  "Home screen - Convert sooner" are `Home/Screen` instances, "Home screen - full length" a `Home/Page` instance, and so is every
  other frame that shows the Home (the Home under the Cash Roulette), never a copy of its parts. The Referral's Home frames show the
  Home as the app looks today: `Current UI/Home screen` (on "Home - First cash out current"), with `Referral/Home banner` nested and exposed.
  For now the app shows only the Home as it looks today (`CurrentHome()` in `app/src/screens/home-current.js`, drawn from "Home -
  First cash out current", its parts `Current UI/...`), and every flow plays on it; our new Home (`Home/Screen`) is in
  Figma only: it is not in the code or the Storybook. While the Treasure Trove is on, the Home of today has the event in its head:
  `Current UI/Home screen`'s `Event` = On, with `Current UI/Event head` (the forest, `Trove/Title`, the fox; nested and exposed, `Ended`
  once the event has ended) over the head's teal `Wave` and the head's parts 160 lower (`EventHead` in
  `app/src/screens/home-current.js`). Folded (`Head` = Folded, the page scrolled), the event stays in the head: `Current UI/Event
  head`'s `Head` = Folded, 160 up, the forest behind the folded head and the title on one line above the top card (`Trove/Title`
  Show = Line); it never leaves the screen. Our new Home's `Home/Event banner` is in Figma only, with it.
- A screen with progress (Tasks, the Money Safe and the like) keeps **three states**: none done, a few done, all done. Not one screen
  per step: the app draws every step between, and its debug menu jumps to them.

## Colours

- **Every colour comes from the library** (the file's variables): fills, strokes, text, gradient stops and shadows. No standalone hex.
- **One palette, used directly:** every layer wears a colour of the shared **Palette**. There are no screen colour sets (the old
  `Home/Color`, `Events and Leaderboard/Color` and `Trove, Tasks and Money Safe/Color` are gone): choose from the palette.
- **One colour, one name:** each colour is in the palette once and is used wherever it appears (the same green on the Home and in the
  onboarding is one palette colour), never under a second name. A colour that nothing uses any more, in Figma or in the app, goes.
- **Keep the palette small:** merge colours that look alike, rather than adding a near-duplicate. Add a colour only when a new feature's
  new state needs one the palette does not have, and add it to the library, never as a loose hex.
- **Text:** dark text is one navy (palette `navy/350`, #053183). Other text is white, the grey of
  the inactive tabs, the task cards' blue, or an accent. Pages are `grey/50` (#f5f4f4), not pure white, except the Help's
  (the Profile, the Help home, the questions and answers, the chat with Besty): white, with its cards, notes and Besty's bubbles
  in the light blue `blue/50`. It is a service of its own, apart from the other popups, and the surveys will use its look too.
- **In the app** the palette is `app/palette.css` (`--p-navy-350`, …, each named after the variable's WEB code syntax), and the screens
  use it directly, as their layers do in Figma: a layer filled with `blue/550` is `var(--p-blue-550)`. No colour names of a screen's own
  (a custom property for a colour is only a setting that changes: a leaderboard row's `--bg` by kind). A stylesheet never writes a hex for a UI colour.

## Type

- **Every text layer uses a text style** from the library. The styles are named font / weight / size (Figma pixels), not by feature,
  and there are only these eighteen: `Jakarta/Medium/28`, `36`, `42`, `48` for running text; `Jakarta/Bold/36`, `42`, `48`, `52`,
  `60`, `72`, `100`, `140` for titles and emphasis; `Baloo/Regular/48`, `52`, `60`, `72`, `100` for the big Baloo titles and numbers (the app draws
  them with Baloo 2 ExtraBold); `Pixelify/Bold/28`.
- **Plus Jakarta Sans in two weights only:** Medium (500) and Bold (700). No Regular, SemiBold, ExtraBold or italic, and no Nunito.
  QUARTZO is gone from the file.
- **No new font sizes.** A text takes the nearest size of its weight, never one in between or a new one (a bold text under 32 becomes
  Medium 28; a tie goes to the smaller size; a bold run inside a Medium 42 sentence is Bold 42). A style is added only when a new
  design needs one the scale cannot give (Bold 42 and Baloo 48 came with the new Home, Bold 140 with the first cash out's popups: what
  they pay).
- **A smaller copy keeps its style:** an instance drawn smaller has its shapes scaled and its words on a smaller style of the scale
  (the Boost card's Size=Thin starburst: 205 of 300 wide, its word on `Baloo/Regular/48`, the size nearest its scaled 49), never a scaled text off the scale.
- **In the app** a size is `--fs: N` on a placed text, or `font-size: calc(N * var(--u))` in CSS, with N on its weight's scale.
- **A text too long for its box steps down its own scale** (a translation's words, above all): Baloo 100 > 72 > 60 > 52 > 48, Jakarta
  Bold 140 > 100 > 72 > ... > 36, Jakarta Medium 48 > 42 > 36 > 28, to the first size that fits, never one in between, and it stops at the
  smallest. One line fits by its width, a text that wraps ends above the next thing placed under it. The app does it on its own
  (`app/src/core/fit.js`, the attribute `data-fit`); every English text of the design fits, so none of them changes.
- Every time a feature is added or changed, unify its type, in Figma and in the app. `python3 tools/figma_home_sync.py check` fails on
  a size off its weight's scale.

## Placing: Figma pixels in the app

- A screen is 1074 Figma pixels wide. In the app `--u` is one Figma pixel: `--u: calc(100cqw / 1074)` on the screen (a container), so
  everything scales with the phone's width and keeps Figma's proportions.
- A part is placed with **the numbers Figma gives**, relative to its component's frame: `.f` is a box and `.t` a text, placed by
  `--x --y --w --h` (and `--fs` for a text). `at(x, y, w, h, fs)` (`app/src/ui/onboarding-parts.js`) writes them.
- So a value read in Figma's inspector goes into the app as it is: no conversion, no rounding to a grid.

## Pictures and corners

- **Illustrations** (shaded art: coins, money, chests, the fox) are pictures, exported from Figma as `.webp` or `.png` into
  `app/assets/<feature>/`, not vectors full of gradients. They do not carry tokens.
- **No rounded corners baked into screens or pictures:** the web shows exactly what the phone shows.

## The app's code

- **One function per Figma component**, with **props named after its Figma properties**: a text property is a string prop, a boolean a
  boolean, a variant a prop with options (`TroveTitle({ show: "Prize" | "Share" | "Timer", amount, timer, time })` for `Trove/Title`).
- **Shared parts live in `app/src/ui/`** (`tab-bar.js`, `screen-head.js`, `emerald-bar.js`, `onboarding-parts.js`); a part used by one
  screen stays next to it (`CashBar()` in `app/src/screens/first-cash-ui.js`). Its styles go in its feature's stylesheet (`app/home.css`,
  `app/onboarding.css`, …).
- **Words live in the feature's flow** (`design-system/onboarding-flow.json` for the onboarding); the component is how
  they look.
- **Motion** is the app's own and calm (things come up a little and fade in); nothing moves with reduced motion. Figma shows things
  still. The effects are named pieces a screen asks for by name (Roll, Gain, Coin spin, Unroll, Letter wave, Swap, Land, Bar glow,
  Reward burst, Grow from / shrink into, Highlight, Bob, Stretch in, Edge light, Badge clear, Confetti): their moves in `app/motion.css`, their
  helpers in `app/src/ui/motion.js`, each a page under **Motion** in the Storybook, and every animation of the app listed on the
  Storybook's Motion page (`storybook/docs/foundations/Motion.mdx`). Use a piece before writing a new keyframe; its timing from the
  tokens (`--easing-*`, `--duration-*`), its colours from the palette (`--mo-glow: var(--p-…)`).
- **A bell rings, by default.** Every bell the app draws swings with `mo-bell` (every 2.6 s, still with reduced motion), as its
  component's own (`First cash out/Bell`, `Trove/Bell`), so a design gets it without asking. A new bell is one of those components,
  or its own component takes `mo-bell`. A bell inside a picture (an illustration) is the picture's and stays still.
- **A button that wants a tap calls for it, by default.** Highlight until it is pressed, its look by
  the button's colour: a green one breathes a gold outline (`mo-highlight`), a blue one has a light run across it as it bounces a little
  (`mo-highlight mo-shine`), since gold sits badly on blue. On a popup that pays, it starts only once the figure has counted up and the
  bills have dropped in.
- **Don't add elements that are not in the design.**
- **Clean up after a fix.** Once an issue is fixed, what showed it goes: the designer's sketch or copy of a component (a loose
  frame beside the components, such as the Event Ended banner drawn for `Home/Event banner`'s `Ended`), and any old layer, frame or
  file the fix replaced. Nothing is kept for later.

## Making a new component

1. **Figma: make the component** in its feature's section, with properties (booleans, text, a variant only where the layout changes, a
   small nested component for a small part that varies). Colours from variables, every text on a text style of the scale.
2. **Figma: use it.** Place instances in the screens (three states for a screen with progress).
3. **App: draw it.** One exported function, its props named after the Figma properties, in `app/src/ui/` if more than one screen uses
   it; the screen draws it with that function, never with its own copy of the markup (a part placed on a long page gets x and y, and
   draws its layers in its own frame). Its styles in the feature's stylesheet, scoped to the screen's class, not to a wrapper only the
   screen has, so the story draws it the same; its colours the palette's (`var(--p-…)`), its sizes in Figma pixels with `--u`.
4. **Storybook: give it a page.** Add `storybook/stories/<feature>/<name>.stories.js`: its title is the Figma name (shared parts under
   `Shared/`), its controls are the Figma properties (same names), and `docs(text, "Figma name")` writes the Figma link, the properties
   and the `code` line on the page. A part placed with Figma numbers gets a stage of its Figma size (`parameters.stage`); a cash-out
   part drawn in points (the toast, Back), its width in points (`parameters.points`).
5. **Snapshot: record it.** Read the file with `design-system/figma-home/extract.js` and add the component to `snapshot.json`, with its
   `code` line (where it is in the app).
6. **Check.** `python3 tools/figma_home_sync.py check` (colours and type), `python3 tools/build.py --check` (the site), and
   `npm run build` in `storybook/`.

## Before it ships

- [ ] Every colour a palette variable in Figma (a new one only if none is close), and the same `var(--p-…)` in the app
- [ ] Every text on a text style of the scale (font / weight / size); Plus Jakarta Sans only Medium or Bold; big titles on `Baloo`
- [ ] Properties, not a variant per state; small nested components for small parts that vary
- [ ] The screens built from instances, three states for progress
- [ ] Pictures for illustrations, no baked corners, nothing added that is not in the design
- [ ] The sketches and old copies the fix replaced deleted, in Figma and in the repo
- [ ] A Storybook page: title the Figma name, controls the Figma properties, drawn by the function the screen uses
- [ ] The component in `snapshot.json` with its `code` line
- [ ] `figma_home_sync.py check` and `build.py --check` pass, the Storybook builds
