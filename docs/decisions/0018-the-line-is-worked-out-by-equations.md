# 0018. The line of a way is worked out by equations, with the streets of the downloaded map

**Date:** 2026-12-30
**Status:** Accepted

## Decision

This adds to 0013, and takes the place of evening out the places with their neighbours.

Three equations give the line, in this order:

1. Whether somebody stands: a hidden Markov model with two states, over how fast the satellites feel the phone go and
   whether its places go on. A stop is one place.
2. Where somebody was: a Kalman filter forward and back, which holds the drift of the signal apart from the way.
3. On which street: a second hidden Markov model, with "on none" as one of its answers. A street pulls at the line only as
   much as that is sure.

The streets are those of the map that lies on the phone. Nothing is asked of anybody, and without a map the first two work
alone. The streets beside a way are kept with it, as `streets` beside its places, because the line has to come out the same
when the map is deleted.

While somebody goes, the line is worked out again each second from the last two minutes, and what is older than 15 seconds
stays as it was drawn. Finish reads the whole way once more.

The notice of the phone counts by the same equations, only forward and without streets.

## Why

Evening out shortens corners, follows every drift, and took a crossing light for a walk. The equations were measured against
walks whose true way is known to centimetres.

A learned model was looked at and left out: what it would have learned from is mostly cars, it is large, and nobody could
say why a line went where it went. Taking the line to the nearest street, as maps for cars do, is wrong for whoever crosses a
square or a field.
