# 0018. A way is worked out by equations

**Date:** 2026-12-30

**Status:** Accepted

## Decision

The line of a way comes from a hidden Markov model for whether somebody stands, a Kalman filter forward and back for where they were, and a second hidden Markov model for the street, with "on none" as one of its answers. Every reading goes into it, also rough places, those of networks beside the satellites, the speed and direction that satellites feel, and the compass, each at its own moment: none is preferred and none left out, and each counts by how far off it may be, which is read from the walk where the phone says too little. Only where nothing but rough places was heard is the line called an estimate. The height comes from one Kalman filter that reads the pressure of the air, the satellites and the downloaded map together and holds the error of each apart. Nothing is asked of anybody, and all of it works without a map.

## Why

Evening out the places with their neighbours shortened corners, followed every drift and took a crossing light for a walk. A learned model was refused: what it would have learned from is mostly cars, it is large, and nobody could say why a line went where it went. Taking the line to the nearest street, as maps for cars do, is wrong for whoever crosses a square or a field. For the height, picking one source for the whole way lost the air over one missing number, satellites alone missed a quarter of the climb in hills, and the mean of the three was worse than all of them together on ways whose height is known. With the felt speed as evidence the length of measured walks came within about 1 to 2 % where it was 1.5 to 3.6 % off, and their speed from second to second was a third to a half nearer; only in a field of short walks the line was some centimetres to half a metre further off.
