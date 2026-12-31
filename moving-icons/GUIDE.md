# How a food is brought to life

Eighteen first tries were looked at frame by frame, and not one passed. This guide is what was found. Read it whole before you draw, and `SLOP.md` too.

## What Google does and we did not
Measured on 52 of Google's own foods and our 36 (`tools/measure.mjs`, `tools/slop.mjs`):

| | Google | Ours |
| --- | --- | --- |
| Whole food shrinks to make room for the act | 0 of 52 | 33 of 36 |
| Free of the crude faults a machine can see | 44 of 52 | 0 of 36 |
| Stays inside its square | 44 of 49, the rest is cut off at the edge as it leaves | flew far out, then was shrunk to fit |
| Whole food at full size in the middle of its loop (its area against rest) | 98 % | 91 % |

Look at `out/sheet1.png` and `out/sheet2.png` (upper row Google). Their acts are **plain**: one big change of the whole outline that reads at 40 pixels. Ours were little stories with five props, splashes and dots. Plain and perfect beats rich and wrong, every time.

## 1. Choose the act
Google's foods do one of five things. Start from these, and pick the one that is truest for your food:
1. **Eaten and served again**: bites with a real bitten edge until it is gone, then a new one arrives (burger, pizza, donut, cheese, pretzel, bacon).
2. **Emptied and filled again**: drunk, poured, scooped, then it rises from below (cocktail, bubble tea, popcorn, salad).
3. **Built up**: the layers drop in one by one and land on each other (burger, pancakes, ice cream).
4. **One part comes loose** and goes back by the way it came, with a cause (the avocado's stone, the corn's leaves, the crab's claws).
5. **The whole body bends**, deeply and softly, and what hangs on it follows late (pear, garlic, onion, lemon, lettuce). Only for soft or springy foods.

Then ask four questions. One "no", and it is the wrong act:
- **Is it this food's own?** Would the same motion fit a potato? Crouch, jump, squash, wobble with a few drops flying fits everything, so it is slop, however well it is drawn.
- **How does it get back?** Say it in one sentence with a cause. What is broken, opened, torn, spilled or dug out **never heals**. It is eaten up and a new one comes, or it is filled again, or a hand's worth of motion closes it the way it was opened.
- **Can I draw every state it passes through?** The act is as good as its worst state. If one needs a splash, a cloud or a flame you cannot draw well, take another act.
- **Can one tell what it is, and what happens, at 40 pixels?**

**Not a food?** Bed, boot, feather, hammer, shoe stand among the foods in the app and follow the same rules, but nobody eats them. They do what they are made for or what happens to them: one plain act of their own that no other icon has.

## 2. Never
Each of these was found again and again, and each is an instant "slop":
1. **Never scale the whole food to make room.** It reads as a balloon losing air. The food keeps one size and one place. An act that does not fit into the square is the wrong act.
2. **Never heal.** The egg's crack turned transparent, the snapped chocolate row slid back and was whole, the torn loaf grew together, the hole in the rice closed by itself. All backwards play is healing.
3. **Never fade, never grow from nothing, never shrink to nothing** in plain sight. Chopsticks dissolved in mid-air, a piping bag swelled out of the void, drops became specks. A thing comes from behind something, from inside something or over the edge of the picture, moving, and leaves the same way. Only steam thins out, and only by getting narrower and breaking up.
4. **Never draw the first shape that comes to mind** for a liquid, dust, fire or crumbs: no circles, ovals, perfect teardrops, three-fingered crowns, five-bump clouds, equal zigzag teeth, four-pointed sparkles, flat oval puddles, ring ripples.
5. **Never hang.** Nothing stops in the air, and the biggest moment is never held: the lid of the egg hung 0.65 s, the squirt of the soda 0.37 s. A flight is one arc: up slowing, down speeding, no second rise. The best drawing may be shown long, a doubtful one never.
6. **Never swap** one drawing for another between two pictures, unless something covers it completely at that moment. The outline has to travel from one to the other (the candy's soft bows became saw teeth in one frame).
7. **Never wipe a finished drawing into view** with a straight mask: the edge of the mask shows as a cut, a thorn or a splinter (frosting, crack line, rings in the milk).
8. **Never let hard things be rubber.** Pot, glass, plate, shell and crust do not squash; they tip, rattle, ring and knock. Dough, fruit, cream and jelly do bend.
9. **Never pair up.** Two crumbs left and right, three drops at one height, four grains in a fan: a machine's idea of chance. Different size, different side, different time.
10. **Never tie loose pieces to the body.** What has left the pot flies on its own; it does not stretch and rock when the pot does.
11. **Never end with "everything wobbles and settles together"**, and never leave the last third dead after a big event.

12. **Never let a thing linger on the edge of the picture.** The app cuts the icon off at its square. What leaves crosses the edge fast, in three or four pictures, and is gone; what stays in view stays whole. A piece cut flat by the edge for a third of a second is slop.
13. **Never push without touching.** If the new bar knocks out the old rest, they touch at that moment, with no gap and no overlap.

## 3. The drawing
- The rest pose is Google's drawing, line for line, at its full size. All that is new is drawn in its style: flat shapes, one darker shade, one light shine, soft corners, colours taken from its own parts.
- **What changes its state changes its drawing.** An opened, broken or bitten place has a cut face with thickness, a darker inside, and an edge that is uneven: big and small teeth, no two alike. Two broken halves fit each other.
- **A bite or a cut goes through everything it meets.** The yolk that is bitten in half shows half a yolk, with its cut face; it does not become a smaller whole one. Tooth marks are in the outline, against the background, not painted on the front.
- **From back to front:** back rim, inside wall, contents, front wall. What lies in something is cut by its front edge and shades it; what stands on something has a contact shadow. Nothing hovers above its place like a sticker.
- **What touches, fits.** Liquid ends at the wall, stays level when the glass tips, and runs up on the leading side. A lid closes on the line it opened from.
- **What bends, bends in a curve.** Bend an outline by moving many points a little, with a smooth function along its length. A corner or an elbow in a leaf, a loaf or a peach is a fault. The shade, the shine and the pattern bend with it.
- Turned edge-on, a thing shows its thickness. It never becomes a hairline.
- Go along every edge at 520 pixels: no slivers, hairlines, specks, steps, gaps, straight cuts, ears.

## 4. The movement
- **Wind up, act, answer, settle.** The wind-up says what is coming (the shell strains before it bursts, the groove opens before the row snaps). The act is the fastest and biggest thing in the loop. One or two things answer it, each later than the last and each in its own way. Then rest.
- **Every movement has a cause one can see.** What hits, moves what it hits: the small part shows the blow, not only the big one.
- **Every event gets its time:** the act may be hard and fast, but its result is seen for at least a quarter of a second, and a new food needs 0.25 to 0.5 s to arrive. What takes three pictures reads as a flicker.
- **Weight:** heavy things start late, stop hard and move little; light ones whip, overshoot and settle last.
- **A loop is 1.2 to 3.4 s** (Google's middle: 2 s). Quiet at rest is fine: Google's stand still for 0.2 s, some for a whole second, always before or after the act. Quiet in the middle of the act is not.

## 5. Liquids, if you must
Best is a liquid that stays in its vessel: it tips, climbs a wall, falls back, sinks as it is drunk. Google throws a liquid once (`water`): one single mass that changes its outline all the way, drop, squash, low uneven sheet, puddle that draws in. Do it like that or not at all: one connected shape with a thick and a thin side, no two fingers alike, a neck that stretches and pinches before anything comes off, and everything that comes off falls into something.

## 6. How to work
Every picture of `tools/show.mjs` is cut at the thin square, as in the app. Look at what crosses it.
You have `noto-static/<food>.svg` (Google's drawing), the kit `tools/stage.mjs` (read it whole), and `reports/<food>-1.md` if your food was checked: what is under "Keep" stays, every finding is answered, and a "Better act" is the place to start.
1. Write down the act in one sentence, how it gets back, and every state you have to draw. Answer the four questions.
2. **Draw the states first, still**, large, each as good as Google's drawing. Only then move them.
3. `node stories/<food>.mjs`, then `node tools/show.mjs <food> 24`. Look at it as somebody who does not know the story.
4. `node tools/slop.mjs <food>` must say `clean`, or each line it still says must have a reason you can give. `node tools/motion.mjs <food>` shows dead time and pops.
5. `node tools/show.mjs --close <food> <from> <to> 9` through the whole loop, light and dark, along every edge.
6. Expect four to eight rounds. If the act is still doubtful after three, the act is wrong: go back to 1.

Rules of the kit: times in per cent, first and last moment alike, plain `#rrggbb` colours, a `story` of one sentence, at most 45,000 bytes, no filters, blur, text or scripts. Work only in this folder and only on your own food's files; no network, no browser, no other tools; if the kit lacks something, write it inside your story file.
