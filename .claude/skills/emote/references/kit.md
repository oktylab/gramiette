# The kit

One icon is one file, `stories/<name>.mjs`, that writes `raw/<name>.svg`. Run everything from the folder that holds `stories/`, `raw/`, `drawings/`, `noto-static/` (drawings by Google) and `icons/` (finished ones, with the app's `theme.css`). `examples/pomegranate/pomegranate.mjs` shows most of it.

```js
import { icon, pictures, spring, teeth } from '<skill>/scripts/stage.mjs'

const { at, t, seconds } = pictures(90)
const f = icon('pear', { seconds, story: 'One sentence with a cause in every step.' })
f.save(
  f.group(
    'body',
    {
      pivot: [64, 118],
      turn: at([
        [0, 0],
        [20, 12],
        [90, 0],
      ]),
    },
    f.range(0, f.parts.length - 1),
  ),
)
```

Places are units of the 128 square. You think in pictures, 30 a second; the kit wants per cent: `t(45)` turns one picture into per cent, `at(list)` the first number of every entry.

## Drawing

|                                                                        |                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `f.parts`                                                              | The still drawing taken apart, back to front: `{ i, fill, opacity, d, box }`. `show.mjs parts <name>` numbers them                                                                                                                       |
| `f.part(3)`, `f.part([3, 4])`, `f.range(0, 9)`                         | These parts as they are. A second argument as for `f.outline` changes them                                                                                                                                                               |
| `f.outline(path, { fill, shape, fade, stroke, width, opacity, hint })` | An outline of your own. `shape: [[at, (x, y) => [x, y], curve], ...]` moves its points; `null` instead of the function is the outline as drawn                                                                                           |
| `f.oval(x, y, wide, high)`                                             | The path of an oval                                                                                                                                                                                                                      |
| `f.window(hint, shape, kids, { outside })`                             | Shows `kids` only inside `shape`, or only outside it. The shape may move and bend                                                                                                                                                        |
| `f.only(hint, from, till, ...kids)`                                    | There from one moment to the other, and not at all otherwise. In per cent, so `t(45)`. For states, and for the old and the new one                                                                                                       |
| `f.eaten(hint, { whole, flesh, shade, inside, bites, back }, ...skin)` | A thing with bites in it. Each bite is `{ at, out, skin, from: [x, y] }`: `out` is the edge where the thing ends, `skin` the edge where its skin ends, `from` where the mouth comes from. `back` is a moment at which it is out of sight |
| `teeth(points, deep, beyond)`                                          | The edge of a bite: the ridges between the tooth marks, how deep each mark is (never two alike; a minus turns the side), and corners outside the thing that close it                                                                     |

## Moving

`f.group(hint, { pivot, move, turn, size, place }, ...kids)`: `move: [[at, x, y, curve]]`, `turn: [[at, degrees, curve]]`, `size: [[at, x, y, curve]]`, with `pivot: [x, y]` for the last two. `place: [x, y, degrees, scale]` stands still. Groups in groups add up.

| Curve, from this moment to the next |                                                                     |
| ----------------------------------- | ------------------------------------------------------------------- |
| `glide`                             | Starts and ends softly. This is what you get if you say nothing     |
| `rise`, `fall`                      | Gets slower going up, gets faster coming down                       |
| `snap`                              | Leaps ahead and runs out: something let go of                       |
| `kick`                              | Goes a little too far and comes back                                |
| `even`                              | The same speed all the way: for lists worked out picture by picture |
| `hold`                              | Stays, then jumps: only where nobody sees it                        |

|                                                                          |                                                                                       |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `spring(from, far, beat, rest)`                                          | Entries for something let go of or hit: swings of `far`, half of it, a third, a fifth |
| `arc(f, hint, { at, land, from, to, high, turn, back, pivot }, ...kids)` | One flight in one arc, faster as it falls                                             |
| `follow(list, late, much)`                                               | The same movement later and stronger or weaker, for what hangs loose                  |
| `press(at, high)`                                                        | An entry for `size`: what gets lower gets wider                                       |

Every list begins and ends alike, or the loop jumps, and the kit says so. What is not seen at 0 begins with its END pose and `hold`, and gets its start pose at the moment it comes into sight.

## Looking

|                                               |                                                                |
| --------------------------------------------- | -------------------------------------------------------------- |
| `show.mjs loop <name> [moments] [from] [to]`  | The loop at a glance, cut off as in the app                    |
| `show.mjs large <name> <from> <to> [moments]` | Large, dark and light in turn                                  |
| `show.mjs small <name>`                       | 48 pixels, a little larger than in a row of the app            |
| `show.mjs rows <name> <name:from:to> ...`     | Several icons, one row each                                    |
| `show.mjs still <file> <file> ...`            | Drawings side by side, dark and light                          |
| `check.mjs <name>`                            | Broken rules a machine can see, dead time, jumps               |
| `dye.mjs <name>`                              | Turns the fixed colours into tones of the theme, the last step |

**Limits.** At most 45,000 bytes, plain `#rrggbb` colours, 1.2 to 3.4 seconds, no filters, no blur, no text. The kit writes the file as small as it can; if it is still too heavy, take points out of the outlines that bend, or moments out of their lists. Bending outlines are kept to a tenth of a unit; `icon(name, { detail: 5, ... })` keeps them to a fifth.
