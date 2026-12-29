// As many as fit beside each other. An odd number, so that one is the middle.
export const SEEN = 7
// From the middle to the last one that is seen, in days.
export const HALF = (SEEN - 1) / 2
// What today loses with each day it is further from the middle; the other days do so in the stylesheet.
export const SMALLER = 0.05
// A longer way is not shown whole: it starts this many days before its end.
export const FAR = 7
// Once it is let go and slower than this, in days a millisecond, it is sure where it stops: so many milliseconds further.
export const SLOW = 0.0025
export const FURTHER = 150
// Further than this from a day it is between two, and may still go to either.
export const BETWEEN = 0.3
// As good as on its day, in days.
export const THERE = 0.05
// Let go and not moving for so long, it stays where it is.
export const STILL_MS = 120
// After so many it is put there.
export const TRIES = 12
