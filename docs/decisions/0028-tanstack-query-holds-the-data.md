# 0028. TanStack Query holds the data of the screens

**Date:** 2026-12-30
**Status:** Accepted

## Decision

`@tanstack/react-query` holds what the screens read and carries what they change, in exactly version 5.109.0, with every
rule of its ESLint plugin on. It is used as its documentation shows, with no hooks of ours around it.

- `src/frontend/queries/` is a layer of its own, between the services and the hooks. It holds a table of questions and a
  table of changes for each owner. Keys are written by hand and begin with the contract and the endpoint. The compiler
  knows both names through `Register`, and a check compares the key with what is asked and refuses one anywhere else.
- The one client stands in that layer too, as it says a refusal in the language of the profile. Parts take it with
  `useQueryClient`.
- The library expects a server behind a network. Ours is a database in the same page, so it always asks, never tries
  again by itself, does not ask because a window comes back, and keeps every answer until the app is closed. Only
  searches, photos and what is looked up in the internet are let go after five minutes.
- A table says what a change makes old and what shows at once, and none may be silent about the first. A part says what
  follows for the person and replaces nothing of the table.
- A refused change puts back what was there only when no newer one waits. The last one shows what is stored.
- `UiWaiting` and `UiLater` are drawn again when an answer has come and no first answer is outstanding, through
  `useUiAnswers`. React may keep a grey shape for 300 ms after the answer is there, and does not when the part around it
  is drawn again. While a part still waits this must not happen: React then tries the waiting parts in two groups, each
  finished group makes it try the other one again, and Today was drawn over 2,000 times until the next answer.
  `useIsFetching` draws again at such moments too. A part that has its answer while another waits can therefore stay
  grey up to 300 ms longer.

Two things are ours beside it, in `queryRefresh`, written with the filters of the library:

- After a change, the twelve pages left last are asked again too. The library asks only for what is on screen, so a day
  opened by a swipe showed its old number and then jumped.
- A question whose first answer is still on its way is asked once more when it is there. The library leaves it alone, and
  the screen kept a number from before the change.

## Why

Our own cache, its row of taps and seven hooks did what the library does, and nobody else knew them. Every change listed
by hand what to say, what to put back and what to ask again.

A correction of a long way takes half a second to work out, more on a phone, and the library sends each of several quick
ones. The table therefore leaves out one that a later one has overtaken: every correction carries the
whole list, so the last is enough.

An error is `unknown` in the library's settings. Most are refusals of our contracts, but a wrong backup file or the
phone throw others, so whoever reads one has to ask what it is.

The callbacks of the library take up to six values, so the limit of four does not hold for this folder.

It costs 50 kB in the first load, 18 kB packed.
