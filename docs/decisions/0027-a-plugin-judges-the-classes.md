# 0027. A plugin of ESLint judges the classes

**Date:** 2026-12-30
**Status:** Accepted

## Decision

`eslint-plugin-better-tailwindcss` judges the classes of Tailwind, in exactly version 4.12.0, and `npm run tidy` puts
right what it can. Every rule of it is on but these five:

- The rules for short forms, for variables and for the place of `!` are covered by the rule for the one written form,
  which asks Tailwind itself. The plugin says to turn them off beside it.
- The rule for line breaks would send its breaks and spaces to every phone, and its repair breaks code now and then.
- The rule for logical sides would rename 174 classes for writing from right to left, which no language of the app needs.

Class strings stand where the plugin looks by itself or by a name: in `className`, in `uiLooks`, and in tables whose
name ends in `_LOOK` or `_LOOKS`. A rule of syntax refuses the other places.

What no plugin can know stays ours: one stylesheet, no `className` as a prop of our parts, no class that the code asks
for, and no clash between a part and its look on a drawn page.

## Why

Our own check read the classes, their order and their form in 131 lines, repaired nothing and spoke only in the check.
The plugin asks the same Tailwind, repairs, and speaks in the editor. On its first run it found a class that nothing had
known since the names changed, in a string our check could not read as one.

It loads a part of Tailwind that is marked as unstable, and a string with many classes for one property keeps it busy
for minutes. So the version is fixed, a newer one is read before it is taken, and it may think for two minutes before it
gives up.
