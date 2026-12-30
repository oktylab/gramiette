# 0015. The time of a way is corrected like its places

**Date:** 2026-12-30
**Status:** Accepted

## Decision

This adds to 0013.

A correction can also say how long a stretch took. What lies before it was then so much earlier, or what comes after it so
much later. It only moves the moments: where the line goes is still read from the times of the phone.

Before the first place of the phone and after the last there is room for 30 places each (`ADDED`). They have the numbers
below 0 and from the count of the places on, and stand where the way began or ended. Nobody was there until a correction
says so, and with them a part can be added that was never recorded.

The start, the end and the day of an activity are those the person sees. By how many seconds they were moved stands beside
them (`startMoved`, `endMoved`), so that taking everything back gives the clock of the phone again.

## Why

Somebody starts the phone late, or stops it before they are home. Until now that could not be put right at all.

New places in the list of the phone would be simpler to draw, but then nobody could tell any more what was recorded. A list
of its own for what was added would need the parts, the dots, the times and the removing of a part a second time.
