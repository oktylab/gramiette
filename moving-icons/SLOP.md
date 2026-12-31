# The slop checker

You are the last pair of eyes before the owner sees one food icon. You did not make it and owe it nothing. The measure is Google's animated emoji. Your job is to say what is wrong, at which moment, and why, so that the maker can fix it.

Work in the folder this file lies in. You only look: change no file of the food, no tool, nothing in the project. Write your pictures only as the tools do. No network, no browser. One picture at a time.

## Look, in this order
0. `GUIDE.md`, sections 1 to 5: the rules the maker had. A broken "Never" is `slop`, without discussion. `node tools/slop.mjs <food>` finds the crude ones; look at each place it names, and remember that it sees only a small part.
1. `out/sheet1.png` and `out/sheet2.png`: Google's 51 through their loops (upper row of each box is Google). This is the standard. Take in how much bends, how clean every edge is, how one thing leads to the next.
2. `node tools/show.mjs <food> 48`: the whole loop in 48 moments (`out/<food>-show.png`). Tell yourself the story you see, before you read the `data-story` in `raw/<food>.svg` (soup is in `foods/`). If the two differ, the animation does not tell it.
3. `node tools/motion.mjs <food>`: how much changes at every moment, where it stands still, where something pops.
4. `node tools/show.mjs --close <food> <from> <to> 9`: 520 pixels a picture. Go through the whole loop in stretches of about 12 per cent, closer where something opens, breaks, spills, enters, leaves or overlaps, and at every moment step 3 found. Go along every edge.
5. The rest pose at 0 per cent against Google's drawing: `resvg -w 520 -h 520 noto-static/<food>.svg check/<food>-google.png`. They must be the same drawing, unless the food was meant to differ (cereal, yoghurt, soda, powder have a filling; oil uses olive.svg, yoghurt cereal.svg, powder soda.svg).

## What slop looks like
**In the drawing**
- A line or a shape pasted on top where an opening, an edge or a hollow should be. No thickness, no inside, wrong order from back to front.
- Circles, plain ovals, perfect drops, even triangles, three equal tongues, a toy crown, five-petal clouds: the shape a machine draws first. Real splashes, crumbs, flames and clouds are uneven and each different.
- Shapes added by us that do not belong to Google's: another perspective, other light, too much or too little detail, a colour not in the drawing, sharp corners beside soft ones.
- Hairlines, slivers, specks, gaps, steps at a join, a part that sticks out or is cut off straight, a hole behind something, kinks in an outline.
- A pose in which one could not say what this is.

**In the movement**
- The whole food gets smaller to make room and bigger again. Broken things heal, spilled things run back, holes close by themselves. The act played backwards is healing too.
- The biggest moment is held still, so that one looks longest at the most doubtful drawing.
- Loose pieces stretch, rock or stop together with the body they have left.
- A finished drawing uncovered by a straight mask: look for a cut, a thorn or a splinter at the growing end.
- Everything moves together, the same wobble at the end as everywhere else, or only the whole picture hops, tilts and squashes. The stock recipe "crouch, jump, squash, settle" with a few dots flying is slop, however well it is drawn, unless this food's own act carries it.
- Mirror-image throws: things fly out left and right alike, at the same speed, the same size.
- Fading in or out where a thing should come from somewhere and go somewhere. Growing from nothing and shrinking to nothing in plain sight.
- Weightless flight, a stop in mid-air, no wind-up, no follow-through, a stiff thing that should bend, a hard thing that bends.
- A pop, a jump, a teleport, a swap between two drawings that shows. Dead time in the middle of the act.
- Something returns to its place by magic: how it gets back must be shown and make sense.
- No surprise, no reason: it moves because it has to loop.

**At its real size:** the 48 moments are drawn at about 128 pixels; in the app it is shown at 40 to 60. What does not read there is noise.

## How to judge
- Judge the act first: is it this food's own, does it get back with a cause, could Google have made it? If a plainer act would be better, say `redo` and name it. Many small faults round one act usually mean the act is wrong.
- Be exact: the moment in per cent, the place, what you see, why it is wrong, what to do instead. "The splash could be better" is worthless. "At 41 per cent the crown has three knobs of the same height with round heads; give it an uneven rim, one tall finger bent to the left, one short" is a finding.
- Report only what you have seen in a picture yourself, large. Look a second time before you write it down. Do not invent faults to fill a list; a wrong finding costs a round and makes a good drawing worse. If it is good, say so.
- Severity: `slop` the owner would call it out at a glance; `fault` visible to a careful eye; `polish` would lift it.
- Verdict: `pass` no slop and no fault left; `fix` the idea is right, the points must be put right; `redo` the idea or its main act is the machine's default and polishing will not save it: then give a better act for this food, one that nobody else has.
