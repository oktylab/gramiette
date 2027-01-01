# Make it move

Measured on 55 of Google's films: the middle, and in brackets the range of most.

|                                 |                                            |
| ------------------------------- | ------------------------------------------ |
| Loop                            | 2 s (1.2 to 3.4)                           |
| Parts that move as a whole      | 2 (1 to 13)                                |
| Outlines that bend              | 11 (4 to 38), none in only 4 of 55         |
| Different start times           | 3 (1 to 15)                                |
| One move from pose to pose      | 0.2 s (0.1 to 0.4), a blow 0.07 s          |
| Turn of a part                  | 33 degrees, up to a full turn              |
| Squash, short side to long side | 0.89, at the hardest 0.5, soft things only |
| Standing still                  | 0.2 s, up to 1 s, at rest or after a bite  |

**Few things move, but they bend, and each move is short.** Movement is made by changing outlines and not by pushing a stiff picture about.

## Four passes

Do not tune the first before the fourth is there.

1. **Poses.** Put the states on the time line, hard, with nothing between them (`hold`): rest, wind-up, the act at its furthest, the answer, rest. Look at 12 moments. If the poses alone do not tell the story, no in-between will. If they are too much alike when small, let the same act go further, and do not look for another.
2. **Paths.** Each part goes from pose to pose on an arc, never on a straight line, and turns round its joint: where it is held, where it stands, where the hinge is.
3. **Time.** The wind-up is slow (0.2 to 0.4 s), the act fast (0.07 to 0.2 s), the result stands (0.25 s or more), the return is calm (0.3 to 0.5 s), then rest. What rises gets slower, what falls gets faster, what a hand or a muscle moves does both, what is let go of leaps ahead. Nothing but a turning wheel moves evenly.
4. **Answers.** Only now what follows, two or three things, each at its own time: the loose part goes on 0.05 to 0.15 s after the body has stopped and swings back once; the soft body gives where it is hit; the contents run up the wall; what is hit, pulled or let go gives way at once, and what lies in it follows piece by piece (the tin rocks back, its tomatoes hop one after the other). Crumbs only where something breaks: three, uneven, and they fall out of the picture.

## Bending

Think of the thing as a rod. How far along is this point, 0 at the foot, 1 at the tip? Turned by `angle * t * t` round the foot it bends like grass, by `angle * smoothstep` round the middle like the sole of a boot. What gets shorter gets wider. A loose part first lags against the movement, then follows, then swings past.

**One function for everything that lies on it:** skin, shade, shine and marks. With a function each, the marks run into the shade.

- **A strong bend** (a chili that rolls up, a tail that snaps shut) needs a spine: store each point as its way along the spine and its distance beside it, then change the angles of the spine. The handles of the curves turn with it; moved like points they make corners.
- **What rolls over itself** in one colour becomes a lump. Let the shade run along the outer edge up to the tip.
- **Hard pieces on a bending stem** (grains, buttons) are groups inside groups that only turn.
- **Parts that share an edge share their key moments**, or a sliver opens between two keys.
- **Tumbling** things bend their outline instead of turning as a group, so that the light stays at the upper left. Gradients do not bend with an outline; there the group carries most of the way.
- **Turning on its own axis** (a twisted wrapper): never narrower than half its width, and the shines wander across and come up again on the other side.
- **A round thing that nods or turns a little** keeps its edge, and what lies on it slides: seeds, spots, shine and shade go far in the middle, hardly at all at the rim, and get narrow there. With `q` from -1 at the left edge to 1 at the right, a point goes `far * (1 - q * q)`. Google's strawberry nods by its seeds alone. Not on flat things: the holes of a biscuit stay where they are.
- **Where a husk or a peel rolls over**, one sees its inside: a dark patch at the lip that wanders down with the fold. Thinner than 4 units it reads as a crack.

## One cause, one list

Write down how strong the cause is over time: the weight on the spring, the tilt of the glass, the pull of the hand. Work out every part that hangs on it from that one list, each with its own strength. Then everything is right together, and one number changes it all.

## Force

One reads force from the contrast, not from the distance.

- **The held breath.** Google's apple is flat within 3 pictures, sinks on by a unit or two for 8 more, begins to leave so slowly that one hardly sees it, and is up in the last 2. The same poses at an even speed breathe like a lung. In with `snap`, a second entry a little deeper, a third where it has hardly left, then the whole way in 2 or 3 pictures. For what is springy or under pressure, not for glass and pots.
- **What is touched answers.** The bowl leans under the spoon that presses, and tips back when the spoon comes free; the bottle jumps back when the cork leaves. Only now does the spoon weigh something. A hard thing tips about its foot, a soft one is pressed in. The answer starts in the picture of the touch.
- **Askew.** What springs up leans to one side, like Google's pineapple. Straight up it is a machine.

## Each after its own nature

Things that move together do not move alike. Before you give two parts the same list, ask what they are made of.

- **A stack:** in the burger the bun rocks, the meat falls quickest and lies, the cheese lands level and only then its corners sink, the lettuce unfolds, and at every landing the whole stack gives a little (`examples/hamburger/`). One bounce for all makes them cardboard.
- **Stiff first, then soft.** The sausage lands in the bun straight as a stick, and 4 pictures later its ends sink into their bow. Those 4 pictures are its weight.
- **A bunch of leaves** bends about one foot, but the ones behind go half as far again as the front one, so it opens like a fan.
- **The lightest goes furthest and rests last.** While the pear is squashed once, its stalk goes along, ahead, far back and ahead again, by more than twice the angle.
- **No two loose parts are equally late.** Of the rabbit's ears one swings out twice as far as the other and stops after it. In the bubble tea the cup tips, the surface answers the other way 7 pictures later, and the pearls come after it in two or three groups, each with its own bow. A crumb still turns as it falls, when the bite is long over.

## A liquid has its own will

It answers the push, and it answers late. When the glass swings, the wine climbs the wall while the glass is braking already, folds over up there and runs back as a hump (`examples/wine-glass/`). So the surface is drawn anew for each of its four or five moments, front edge and back edge as two lines, the back one a little later, all of it under the window of the glass. A flat disc that tips along with the glass is a lid.

- **It sinks** hanging higher at both walls than in the middle, and a film stays on the glass above it.
- **It is filled** in unequal bumps, heaps up at one side, tips to the other, and lies still only long after the pouring is over.
- **There is only as much of it as there was,** and the thicker it is, the slower it runs.

## Eaten, and a new one

- **A bite** falls within two pictures. Before it the thing is pulled a little towards the mouth, after it it swings back. The result stands for at least 8 pictures. Two or three bites are enough; the last takes all that is left.
- **The old one and the new one** are the same drawing in the same place, each there only in its time. The new one comes over the edge, and the edge may cut it for 3 or 4 pictures. If it knocks the old one out, they touch at that moment.
- **A flat new one** (biscuit, lid, slice) comes in edge-on, a bar as thick as the thing is, and turns its face to us as it lands, most of it within 3 pictures.
- **A stack** that is built up: draw all tops first, then what drapes over them, then all fronts. The order then holds through the whole fall. Pieces that arrive one by one need the ends drawn that the finished picture hides.
- **What rises out of something** (dough, a kernel, foam) needs a window whose lower edge is the front of the hole; it gets wider with the thing, and its ends are round.

- **What moves by itself** (a leaf on the peach) does not belong under the mask of a bite, or the cut wanders over it.
- **A spoon that lifts something** is drawn twice, its back rim behind the load and its front wall before it. The load goes with it only once the spoon is right under it.
- **A peel** that opens is the hanging strip of the open drawing, as long as what is torn already and turned up at its root, while the fold goes down the fruit. Four poses are enough.

## Broken and knocked

- **To break something long**, hold both tips and turn each half round its own tip: the break opens on the outer side and all stays in the square. Draw the inside behind both halves, so that the opening uncovers it.
- **When two things knock**, work out where their outlines touch before you set a time. The eye is easily 20 units off.
- **If a swing has no room**, let what holds it swing the other way.

## When a state is swapped

A state is swapped for the next where something covers it or within the two pictures of a blow. Hold its last shape until that moment, or it begins to bend back to its rest pose while it is still seen. What is taken away is drawn exactly in the gap it leaves, in the same picture; the edge of a cut travels hidden behind the tool that makes it. When a slice tips over, its hidden face comes into sight: change what lies in front at the moment the face is seen edge-on.
