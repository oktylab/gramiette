# 0020. Files stand by their subject and not by their kind

**Date:** 2026-12-30
**Status:** Accepted

## Decision

On the side of the screens a file is named and placed after what it is about. There is no file for constants, for hooks,
for types or for helpers.

| What | Where it stands |
| --- | --- |
| a component, a class | a file of its own, with its name |
| a number, a type, a function or a hook that one file uses | in that file |
| what several files of a topic use | a file of that topic, named after its subject |
| what two features use | a family of `src/components/` |
| what works without a screen | a system of `src/page/` |
| what can be answered without the app | `src/rules/` |

A feature never imports another feature. It opens the other by its address, or both take the part from a family.
A folder holds at most 15 files, and the topics are one level deep.

This takes the place of the split of each screen file into parts, logic, constants and styles.

## Why

A change to one thing touched four files of one folder, and an agent read all four to understand forty lines. The same
helper was written again in the next feature, because nobody looks for it in a file called logic.

The other choice was one longer file per screen with its small components inside. It was dropped because a component in a
file of its own is found by its name, and the owner had asked for that.
