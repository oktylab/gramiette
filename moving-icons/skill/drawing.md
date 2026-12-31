# Draw it

Measured on 97 of Google's drawings (`study/drawings.mjs`; middle, and the range of most in brackets). `out/all-still.png` shows them all side by side, `node skill/study/layers.mjs <name> ...` takes some apart layer by layer. Look at the three that are nearest to your thing before you draw a line.

| | |
| --- | --- |
| Square | 128 x 128, the drawing fills 120 of it (one side always; the other down to 80), foot at y 124 |
| Shapes | 12 (6 to 28) |
| Flat colours | 6 (3 to 11). Four of five have no gradient at all |
| Shade on the main shape | 0.13 darker in OKLCH (0.07 to 0.28), hue turned about 15 degrees towards red, warm things warmer; one big area, up to a fifth of the shape |
| Shine | 0.16 lighter (0.06 to 0.31), hue the same; small, 3 % of the shape |
| Lines | hardly ever a stroke, never an outline round the thing |

## In this order
1. **The outline.** One closed path of the whole thing, few points, long curves, each side a little different from the other. Nothing in nature is a mirror image: the lemon leans, the tomato is flatter at the left. Fill it black in your mind: is it this thing and no other? If not, no detail will save it.
   - Long things lie on the diagonal, from lower left to upper right or the other way (baguette, carrot, hammer, prawn). Round ones stand and lean by a few degrees. Vessels stand straight.
   - **Seen a little from above.** Every rim is an ellipse, 0.2 to 0.5 as high as wide (bowl 0.2, saucer 0.3, cup and pot 0.45 to 0.55), and the foot curves the same way. A box shows its top, its front and one side, in three tones.
   - Every corner is rounded, at least by 2 units. Tips are blunt.
2. **The big second area.** What divides the thing in two at first sight: contents against vessel, cut face against skin, crust against crumb. Big, simple, another colour.
3. **One shade.** A broad crescent along one side, wide in the middle and running out to nothing at both ends. Which side is free (Google has it right as often as left, below as often as above): choose the side that makes the body turn, and keep to it in all states of the same icon. It turns the flat shape into a body. Where one part lies on another, a narrow shade under its edge.
4. **One shine**, mostly upper left (two of three), a little inside the edge, never on it: a fat bean or comma that bends with the outline, thick at one end. Sometimes a dot under it, like the point of an i. On glass and wet things white, on all else the light tone of the skin.
5. **The mark.** The one detail that tells which thing it is: the seeds, the scores in the crust, the laces, the leaf. Few and big: 3 to 9 pieces, of different size, unevenly set, denser at one side, following the round of the body and cut off at its edge. Not 20 specks.
6. **Stop.** If you can take a shape away without missing it, take it away.

## Colour
Pick the main colour strong and clean, not greyish: read from the drawings: red `#ff5117` or `#ff2a23` with the shade `#dc0d28`, orange `#ff8e00`, yellow `#fcc219` with `#f7932a`, light green `#b7d118`, green `#7cb342` with `#558b2f`, leaf `#5b9821`, purple `#a363b1` on `#4c186e`, blue `#4ec1f5`, crust `#e07f14` with `#ac5811` and the crumb `#ffebca`, leather and wood `#a06841` with `#4e342e`, metal `#82aec0` with `#2f7889`, grey glass `#e0e0e0` with `#c0c0c0`. Take colours from a Google drawing of the same stuff wherever there is one; two things made of the same stuff have the same colour in all icons. From the main colour make the shade and the shine by the table. White things are not white: cream or cool grey, with white only as the shine. Black is a deep brown (`#4e342e`), blue-black (`#263238`) or, for iron, `#2f2f2f`.

## The insides and the states
An act shows what the still icon hides. Draw each state as its own finished drawing, by the same six steps, on the same foot and in the same light:
- **a cut or bitten face** is paler than the skin, shows the skin as a rim of even thickness, and has its own mark (yolk, stone, layers, holes). A bite is two or three arcs of different size with blunt ridges between them, cut out of the outline itself;
- **a break** is a jagged edge of long and short teeth with a side wall behind it, darker;
- **an opening** has a back rim, a dark inside, the contents, a front rim, in that order.
Put all states in one row at 200 pixels, beside the nearest Google drawing. Would you believe one hand drew them all? Only then go on.

## The file
`drawings/<name>.svg`: `viewBox="0 0 128 128"`, plain `<path fill="#rrggbb" d="...">` from back to front, no groups, no strokes, no classes. Copy it to `noto-static/<name>.svg`: from there the kit reads it like one of Google's. States you need only in the act are paths in the story file, or helper drawings `drawings/<name>-<state>.svg`.
Write curves with `C`, by thinking in points and handles: a smooth point has its two handles on one straight line; an oval quarter has handles of 0.55 of its radius. Draw, picture it (`resvg -w 520 -h 520 drawings/<name>.svg out/<name>-still.png`), look, move the points. Five to ten rounds for the outline alone are normal.
