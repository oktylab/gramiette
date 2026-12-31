# 0029. What is said about a day is one table

**Date:** 2026-12-30
**Status:** Accepted

## Decision

Body readings, what is said about a day, targets, check-ins, goals and the readings a scale must not bring back are rows
of one table, `records`: one for each person, kind and day. What a kind holds is JSONB with a shape in zod, checked by
its column whenever it is written or read. The kind stands in the data, and the database takes its column from there.

- No row says how long it counts. The question knows, and a goal ends where the next begins.
- Activities work the same way. What every activity has are columns, what a kind has is data: small for the lists, and
  apart from it the places of a way.
- A kind is one word. The stored shape, the energy and the look each have a table over all words, so the compiler names
  every place without an answer. There is no single description, because it would bring all of it into the first load.
- A file or a backup of an older version is refused with a sentence that says so.

## Why

Four tables held the same thing, a person, a day and something said, and each had its own repository, row type and
mapping. The gym and other kinds are to come, and fields for each of them in the table of activities were refused by the
owner. A new kind is now a shape and needs no migration.

Tried and refused, with three years of rows for two people and 400 ways:

- A number column beside the data: 3.8 ms for the weights of a year, 3.7 ms without it.
- One piece of data for an activity: a list of 90 days took 16 ms instead of 3, and a change from foot to bike wrote
  167 kB instead of 4, because Postgres unpacks and writes a value as a whole.
- The kind in a column of its own, written beside the data: the two can disagree.

The price is that the database no longer looks into the data. SQL by hand can store a weight of 820 kg, which is refused
when it is read.
