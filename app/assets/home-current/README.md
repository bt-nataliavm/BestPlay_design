# The Home as the app looks today

Pictures of the Home as players have it today (Figma page "Home - First cash out current", `Current UI/Home screen`,
the frames of the section "Home screen"), drawn by `app/src/screens/home-current.js`: the only Home the app shows for now. The parts a player changes
are live (the top card, the first cash out's bar, the card, Turn on alerts, the Referral's banner, and the tabs: the app's one bar,
`TabBar` in `app/src/ui/tab-bar.js` with its icons in `app/assets/home/`); the rest is these pictures, exported
from the frame at its own width (1080, the long ones at 1074) and re-encoded as WebP from the masters in `tools/assets/home-current/`.
They are pictures (shaded art), not vectors, and carry no tokens.

| File | Where it is used |
|---|---|
| `pattern.webp` | the games drawn on the head's blue (Figma `pattern 1` in the frame `wave`: white, faint, 1095 x 813, lossless), over the blue from its top (up 116 without the bar). The blue and its wave are not a picture: `HeadWave()` in `app/src/screens/home-current.js` draws the frame's three wave layers as their shapes in palette colours, so the page that scrolls under the head goes under the wave itself |
| `double.webp` | Double Your Coins!, under the top card (a button: coming next) |
| `streak.webp` | the streak, under it (a button: coming next) |
| `double-small.webp` | Double Your Coins! as the head shows it folded, as the page scrolls (the Home screen's Head=Folded, 995 x 135): drawn from `double.png`'s own art, the target, the coin and the sparkles lifted out of it (a button: coming next) |
| `card-fox.webp` | the fox on the cash onboarding's card (`CashCard()` in `app/src/screens/first-cash-ui.js`) |
| `rest.webp` | the rest of the page under the card: the Mission Board to the end of the games, with the board's two tiles left out (the page's grey, `grey/50`, where they are) |
| `best-maker.webp`, `cash-rewards.webp` | the Mission Board's two tiles, cut from the same frame at their places on `rest.webp` (510 x 432 at 12, 140 and 552, 140 of its 1074 x 5424): buttons on it (`MissionBoard()` in `app/src/screens/home-current.js`), Best Maker opens Tasks (`#/tasks`), Cash Rewards the Money Safe (`#/safe`) |
