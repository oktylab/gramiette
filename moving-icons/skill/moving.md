# Make it move

Measured on 55 of Google's films (`study/motions.mjs`; middle, most in brackets):

| | |
| --- | --- |
| Loop | 2 s (1.2 to 3.5) |
| Parts that move as a whole | 2 (1 to 13) |
| Outlines that bend | 11 (4 to 38), none in only 4 of 55 |
| Different start times | 3 (1 to 15) |
| One move from pose to pose | 0.2 s (0.1 to 0.4), hits 0.07 |
| Turn of a part | 33 degrees, up to a full turn |
| Squash, short side to long side | 0.89, at the hardest 0.5, soft things only |
| Quiet | 0.2 s, up to 1 s, always at rest |

So: **few things move, but they bend, and each move is short.** Movement is made by changing outlines and not by pushing a stiff picture about.

## Build it in four passes
Do not tune the first pass before the fourth is there.
1. **Poses.** Put the states on the time line, hard, without anything between (`hold`). Rest, wind-up, the act at its furthest, the answer, rest. Look at 12 moments: is the story told by the poses alone? If not, no in-between will tell it.
2. **Paths.** How does each part get from pose to pose? On an arc, never on a straight line; round its joint, not round its middle. Something thrown follows `arc`. The pivot of a turn is where the thing is held or stands.
3. **Time.** Wind-up slow (0.2 to 0.4 s), act fast (0.07 to 0.2 s), the result stands (0.25 s or more), the return calm (0.3 to 0.5 s), rest. Things that rise get slower (`rise`), things that fall get faster (`fall`), what moves by a muscle or a hand does both (`glide`), what is let go of leaps ahead (`snap`). Nothing moves evenly but turning wheels.
4. **Answers.** Now, and only now, what follows: the loose part goes on when the body has stopped, 0.05 to 0.15 s later, and swings back once; the soft body gives at the place where it is hit; the contents run up the wall. Two or three answers, each at its own time. No crumbs unless something breaks, and then three uneven ones that fall out of the picture.

## Bending
`shape: [[at, (x, y) => [x, y], curve], ...]` moves every point of an outline. Think of the thing as a rod: how far along it is this point (0 at the foot, 1 at the tip)? Turn it by `angle * t * t` round the foot, and the thing bends like grass; by `angle * smoothstep` round the middle, and it bends like a sole. Give the same function to the shade, the shine and the mark, and they stay on the skin. Volume stays: what gets shorter gets wider.

## Tools
`stories/<name>.mjs` with `../tools/stage.mjs` (read it whole; `stories/shoe.mjs` and `stories/chocolate.mjs` are good examples). Then `node stories/<name>.mjs` and:
- `node tools/show.mjs <name> 24`: the loop at a glance; `--close <name> <from> <to> 9`: large, light and dark;
- `node tools/slop.mjs <name>`: fades, shrinking and growing from nothing, a shrinking whole. Must say `clean`;
- `node tools/motion.mjs <name>`: what changes from picture to picture, dead time, pops.

## Look
Three looks, each for one thing, and no more than you can name:
1. **Small**, 40 to 60 pixels, 24 moments, without thinking of your story: what is it, what happens? Say it aloud. If the sentence is not your sentence, back to the poses.
2. **Large**, along every edge: slivers, gaps, corners in a bend, order, straight cuts at the edge of the square.
3. **Beside Google's**: `out/sheet1.png`. Is yours busier? Take something away. Is it stiffer? Bend something. Is it slower? Cut the time.
