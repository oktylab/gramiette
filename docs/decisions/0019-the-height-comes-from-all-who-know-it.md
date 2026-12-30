# 0019. The height of a way comes from everybody who knows something about it

**Date:** 2026-12-30
**Status:** Accepted

## Decision

This adds to 0018.

Three say how high somebody is, and each is wrong in its own way:

- The pressure of the air tells a flight of stairs, but not how high all of it lies, and it drifts with the weather.
- Satellites know about how high it is, but wander by some metres for minutes.
- The downloaded map never drifts, but some maps have the roofs of a city in them, and none knows a bridge.

One Kalman filter, forward and back, reads all three, and holds the error of each apart from the height. Whoever is missing,
all along or for a while, says nothing, and the others go on without a step. There is no order of who is asked first.

How far the map can be trusted is not known from its maker. It is read from the way itself: where the map rises and nobody
else does, the map is wrong. How steep the way is and how much this phone's satellites wander are read from it as well.

One odd number is doubted. Several in a row are believed when the air says them, for that is a lift or stairs. A break is
no climb, however much higher the way goes on after it.

The height of the map is kept with the places, as `ground`, and stands in the file somebody saves, because the height has
to come out the same without the map.

## Why

Until now one of them was picked for the whole way: the air, or else satellites, and one missing number of the air was
enough to lose it. Satellites alone missed a quarter of the climb in hills, and made some up on the level.

Measured on ways whose height is known, and which the numbers were not chosen on, all three together are the best everywhere,
and none makes the others worse. Taking the mean of the three, or the map wherever there is one, was worse: the roofs in a
map are up to 20 m high.
