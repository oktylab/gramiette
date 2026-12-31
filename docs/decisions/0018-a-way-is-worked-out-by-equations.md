# 0018. A way is worked out by equations

**Date:** 2026-12-30

**Status:** Accepted

## Decision

The line of a way comes from a hidden Markov model for whether somebody stands, a Kalman filter forward and back for where they were, and a second hidden Markov model for the street, with "on none" as one of its answers. The height comes from one Kalman filter that reads the pressure of the air, the satellites and the downloaded map together and holds the error of each apart. Nothing is asked of anybody, and all of it works without a map.

## Why

Evening out the places with their neighbours shortened corners, followed every drift and took a crossing light for a walk. A learned model was refused: what it would have learned from is mostly cars, it is large, and nobody could say why a line went where it went. Taking the line to the nearest street, as maps for cars do, is wrong for whoever crosses a square or a field. For the height, picking one source for the whole way lost the air over one missing number, satellites alone missed a quarter of the climb in hills, and the mean of the three was worse than all of them together on ways whose height is known.
