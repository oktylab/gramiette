# 0014. An activity is on foot or by bike, and each stretch counts by its own speed

**Date:** 2026-12-30
**Status:** Accepted

## Decision

This changes the kinds of 0011.

There are two kinds: on foot and by bike. The app tells them apart by the speed, and a person can change it. Whether
somebody walked or ran is not saved, and no part of a way says it. Only the title of a finished one is a word people use,
such as "Morning run", worked out from its pace each time it is shown (`titleOf`).

What it burns is added up over stretches of 100 m, each with its own speed and its own rise. On foot there is an equation
for walking and one for running, and the lower of the two counts. A bike has the table of the speeds on the flat, and the
work against its weight for a hill. The numbers and their sources stand in `src/config/energy/activity.ts`.

## Why

One kind for a whole way was wrong for every way that had both in it, and one equation over all of it was then wrong in one
of the parts. People change from a walk to a run about where the two equations meet, so the lower one needs no
label, and the number does not jump where one takes over from the other.

Taking the mean speed of a whole way would be simpler, but the cost does not grow evenly with the speed, so a mean hides
what the fast part took.
