# Sprout, the first buddy

The parts of Sprout (Figma file `xx3Wl01iiG5MWSoqtC0vz8`, frame **Buddy 01 · Sprout**, `32799:17874`), cut from the designer's
**Animation Sprites** (`32799:17903`) beside the character, so that `app/src/ui/sprout.js` can put it together and move it. Each part is
placed where the frame's **Assembled Preview** (`32799:17906`, 163.6 x 232.6) has it: those pixels are the puppet's units. They are
pictures (shaded art), not vectors, and carry no tokens.

How they were made: the sprite sheets were exported from Figma (the parts, the face kit, the extras), each part cropped as Figma crops it
in the Assembled Preview, its stray pixels and fringe cleared, scaled to 3.5 pixels per unit (sharp at about 3x on a phone) and saved as
WebP (quality 90, full-quality alpha). Nothing was redrawn: the two shadows are the Assembled Preview's own effects, rendered with its
values (the skirt's shadow on the body: its shape, an inner shadow of `#c18a37` 69.12 down, a 2.7 blur; the sprout's shadow on the hood:
its radial ellipse of `#4D7509`), since a picture cannot carry an effect.

| Files | From | What it is |
|---|---|---|
| `foot-l`, `foot-r` | **Food** (`32799:17936`, the feet) | the two feet |
| `body` | **Body** (`32799:17948`) | the body under the skirt |
| `arm-l`, `arm-r` | **Arms** (`32799:17933`) | the arms, each turning at its shoulder under the skirt |
| `skirt`, `skirt-shadow` | **Leaf Skirt** (`32799:17945`) | the leaf skirt, and the soft shadow it casts on the body (moving with it) |
| `head` | **Head** (`32799:17942`) | the hood and face, without eyes or mouth; the sprout's shadow on the hood is part of it |
| `stem`, `leaf-l`, `leaf-r` | **Sprout** (`32799:17939`) | the sprout cut in three so the leaves can droop and lift on their own: a straight seam down the middle, the leaves ending just under the fork, the stem kept to its own width |
| `eye-<kind>-l`, `eye-<kind>-r` | **Eyes 1**, **Eyes 2** (`32799:17926`, `32799:17927`) | the face kit's eyes, each clipped to its own cell and aligned on the eye's centre: `open`, `look`, `worried`, `cry`, `sparkle`, `happy` (^ ^), `squint` (> <), `sleepy`, `drowsy`, `dizzy`, `shut`, `rest` (asleep), `sad`, and `lid` (half shut, for a blink) |
| `mouth-<kind>` | **Mouth** (`32799:17930`) | the eight mouths, aligned on the mouth's centre: `open`, `grin`, `o`, `pout`, `wail`, `wavy`, `line`, `cat` |
| `spark-s1` to `s3` | **Sparkle** (`32799:17954`) | Very Happy's three strokes (the right-hand sparkle is the left one mirrored, as in the States) |
| `bubble-cloud`, `bubble-dot1`, `bubble-dot2` | **Thought Bubble** (`32799:17955`) | Hungry's thought: the cloud and its two dots |
| `zzz-z1` to `z3` | **Zzz** (`32799:17953`) | Sleep's three Z, small to big |

Where each goes, in units, is `PIC` in `app/src/ui/sprout.js`; what each turns about is `PIVOT`. The five moods held still match the
frame's **States** (`32799:17879`): Happy, Very Happy, Hungry, Sad and Sleep.
