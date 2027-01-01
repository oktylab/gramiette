# 0031. An emoji moves only as an answer

**Date:** 2026-12-31
**Status:** Superseded by 0032

## Decision

The pictures of foods and things are Google's Noto Emoji, with some drawn or moved by us, and stand in `data/emoji`. They
stand still, but for three moments, each the answer to what somebody just did with that very thing:

- a food or a drink was logged: its picture stands in the notice in place of the check mark, and moves there;
- a picture was chosen for a food, a recipe or a meal: it moves in its place once the list has closed;
- a weight was saved: the scales move in the row of that day on Today.

It moves once and for three seconds at most, a third of a second after the answer came, so that the page is at rest. A new
one ends the one before, so of five foods logged quickly only the last moves. What was refused, a food with a photo and
whoever wants less motion see a picture that stands. Whoever leaves the page and comes back finds it at rest.

`uiEmojiMoves` alone knows which place may move. A fourth moment is a new decision.

## Why

The owner wanted the emoji alive, and neither overwhelming nor sloppy. Something that moves without a reason draws the eye
from the numbers people came to read; something that answers a tap says that it worked.

These were weighed, and stay still or were refused:

- The rows of a day, the search, favourites and recipes: names and numbers are read there, and up to forty pictures would
  compete.
- The list of pictures to choose from: they are being compared.
- The head of the sheet of a food, and the drinks: it opens many times a day, and the same picture would move again
  seconds later, when it is logged.
- The choices of the setup: a tap leads to the next question, so a film would be cut off or hold people up.
- The foods around the logo on the first page: they already fly in, and eight films are everything at once.
- The drawing inside the page instead of in an `<img>`: a film has up to 400 elements, and its names would meet those of
  the page.

The price of the `<img>` is that it sees neither our theme nor our setting for less motion, so the build works its colours
out, and the app decides whether the film or the still is shown. A web view also draws such a film on its main thread, which
is why there is one at a time.
