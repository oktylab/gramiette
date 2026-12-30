# 0011. Only ways are recorded

**Date:** 2026-12-30
**Status:** Accepted

## Decision

This takes the place of 0005.

An activity is a way somebody went: one row with its times, its line and what follows from the line. It starts with one tap
and no question; whether it was a walk, a run or a ride is told from the speed, and can be changed. The gym, counted sets,
rounds, lengths and the treadmill are gone.

A phone that comes from 1.1 keeps its ways, measured once more (`OlderActivityService`). What had no way stays in the table
`older_activities`, unseen, so that nothing of somebody's is deleted by an update.

## Why

Six ways to record made a second app inside the diary, with a screen, buttons and numbers for each. The way is the one the
phone can record by itself, and the burn that is learned from food and weight holds the rest already.
