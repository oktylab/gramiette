---
title: How your phone measures a route
summary: Why the same walk is never the same length twice, and what makes it better.
group: app
icon: crosshair
order: 30
updated: 2026-12-29
---

## In short

- Expect a route to be off by a few percent, more between high houses and under trees.
- Keep the phone where it sees the sky: a hand, an arm, the top of a bag.
- Compare a route with itself from week to week, not with a sign on the path.
- Height is less sure than length. A phone with an air pressure sensor does much better.

## Where the error comes from

Once a second the phone works out where it is from satellites, and it is always a few metres off. A line through such places zigzags around the way you really went. That makes it too long, on average, even when no single place is far off. This holds for every GPS device that writes down many places [@ranacher2016].

Two things soften it. The errors of two places right after each other are often alike, so they cancel out in part [@ranacher2016]. And in the open the places are simply better.

There is an error the other way, too. Between houses and under trees places go missing or are evened out, and corners get cut.

## How large it is

Eight sport watches were tried 36 times in a town, a forest and on a running track, while walking, running and cycling. On average they were 3.2 to 6.1 % off. In the town and the forest they mostly said too little, by up to 9 %. On the open track six of the eight were good. Running gave larger errors than walking and cycling [@gilgenammann2020].

Those were watches with their own tuning. Nobody has tested your phone in your street, so take a few percent as a fair guess.

## Climbing

Satellites know height worse than place, so a flat walk can look like many small hills. Gramiette counts a climb only when it is larger than the noise: 2 metres with an air pressure sensor and 6 metres without one. These limits are our own choice. Without the sensor small hills are missed, so the climb is on the low side.

Weather changes the air pressure as well. On a long day out, that can add or take away some metres.

## Who it does not fit

A lap on a running track, a boat close to a high wall, or a walk of a few hundred metres: there the error is large beside the way itself. In a tunnel or indoors there are no places at all. Use the treadmill there.

## In Gramiette

Gramiette reads the satellites itself, once a second, and asks no other company where you are. A place the phone calls unsure by more than 30 metres is dropped, and so is a jump nobody could walk, run or ride. The line is evened out, and small steps count only once they add up to 8 metres. That way a phone on a table does not walk.

We chose these limits with made-up routes through a town, where the true length is known. Read as it comes, a walk came out 8 to 44 % too long. With the limits it was right within about 3 %. That test was ours, on a computer, and is no study.

When you stand still, the time goes on but does not count for your pace. When the signal is lost for longer than half a minute, the gap is drawn dashed and adds no distance.

The map comes from OpenStreetMap. Your route is drawn on the phone and never leaves it.
