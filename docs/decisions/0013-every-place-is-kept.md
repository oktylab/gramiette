# 0013. Every place the phone reported is kept, and corrections stand beside them

**Date:** 2026-12-30
**Status:** Accepted

## Decision

This adds to 0011.

A finished activity keeps two things more than its line: every place the phone reported (time, height, how exact it was,
air pressure, speed, breaks) and the corrections a person made. The line, the distance, the time and the climb are worked
out from those two. A correction says what a stretch or a point was. It never changes a place, so each can be taken back.

An activity from before has its line alone. Its places are taken from that line when somebody corrects it.

## Why

Until now Finish kept the line that was already cleaned. What was unsure, where the phone jumped and where somebody stood
was lost with the next recording, so a saved walk looked surer than it was, and a mistake of the app stayed for good.

Correcting the finished line itself would take less room, but after a few corrections nobody could say any more what was
recorded, and a better way to clean a line could not correct older walks.
