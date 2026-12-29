# 0005. Portion records activities, and each is one row

**Date:** 2026-12-29
**Status:** Accepted, adds to 0003 and 0004

## Decision

Portion records what somebody does: walks and rides with their route, the gym with its sets, lengths in a pool, rounds.
Food stays the first thing of the app, and the button to add stays for food alone.

One activity is one row. What every kind has (when, how long, how far, how high) is a column. What only its kind
understands (sets, rounds, lengths, the speed of a treadmill) is one value beside them, with a version in it, and so is the
line it went. An exercise is stored by a fixed id and never by its name. The energy of an activity is not stored: it is
worked out from the activity and the weight of that day, so a better formula corrects the past too.

A row is there from the first second and has no end until somebody finishes it. The places of a route are the exception:
the phone writes them into a file of its own while it goes, because the page sleeps when the screen is off, and they
come into the row once, at the end.

An activity never raises the food of its day. The burn that is learned from food and weight has it in already.

## Why

Weekly totals over ten years with 2,080 gym sessions and 1,560 walks of an hour took 5 ms in one table, and opening a walk
1 ms. With each place as a row of its own, opening a walk took 17 ms and the code five tables. A table for sets was measured
too: it would answer questions over all sets three to six times faster. Nothing asks them yet, and moving the sets there
later takes a tenth of a second.

What is given up: the database cannot point from a set to an exercise, so the contract checks what stands in the value.
Steps, health services and heart rate straps are not read.
