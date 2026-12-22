# Ticket film

The 12.5 s product film (ticket, checkout, the venue fills up, sold out, logo), played live by code: three.js and canvas draw every frame
as a pure function of time, `film(t)`. `python3 tools/build.py` puts it all in one page, `prototype/tickets-film.html`, which works on its own too.

| | |
|---|---|
| `src/00-core.js` | words, price and brand (`FILM`), colours, easing, motion blur, type |
| `src/10-chrome.js`, `src/20-ticket.js` | the chrome object and the ticket |
| `src/30-tickets-checkout.js`, `src/40-venue.js`, `src/50-soldout-logo.js` | the scenes |
| `src/80-film.js` | which scene plays when |
| `player/` | the page: play and pause, the scrub bar, sound, full screen |
| `sound.mp3` | the soundtrack, synthesised for this film (no samples) |
| `vendor/` | three.js 0.188.0, only the parts the film uses, and Inter Display 4.1, with their licences |

Everything in `src/` and `player/player.js` runs in one scope, in the order of the file names. The film keeps its own colours and type (it is
an ad, not a screen of the app), so the app's palette and text styles do not apply to it. Live, it draws 2 to 8 subframes of motion blur a frame, as many
as the computer keeps up with, and 16 when it is paused.
