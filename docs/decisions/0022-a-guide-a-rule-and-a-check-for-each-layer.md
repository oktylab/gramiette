# 0022. Each layer has a guide, a rule file and a check

**Date:** 2026-12-30
**Status:** Accepted

## Decision

| Piece | What it does |
| --- | --- |
| `docs/guides/<layer>.md` | says how a file of the layer is written, in numbered rules with the reason of each |
| `.claude/rules/<layer>.md` | orders an agent to read the guide as soon as it touches the folder |
| `tests/plugins/conventions/<layer>.ts` | lists what it refuses, names the guide, and runs with `npm run check` |

A check without a guide is refused, and so is a guide that no rule file points to. The shape of guides, decisions and
plans is checked too.

No script opens the app in a browser any more. How a screen looks is judged by the owner on the phone.

## Why

One long guide for all of `src/` was read for the first file of a session and forgotten by the tenth, and what it asked
for held only where a check stood behind it. The owner's backend works with these three pieces, and an agent that knows
one of the two repositories finds its way in the other.

The scripts that drove a browser had grown to a program of their own with a guide and a hook. The owner had them removed.
