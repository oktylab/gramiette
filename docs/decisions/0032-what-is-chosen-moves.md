# 0032. What is chosen moves

**Date:** 2026-12-31
**Status:** Accepted

## Decision

An emoji stands for what a person eats, drinks, does or is. Whatever somebody chooses, opens or logs that has one moves
once, and every emoji the app shows has a film.

- **Chosen:** an option with an emoji moves as it is tapped: in the setup, among the drinks, the tags of a day, the pictures
  of a food and the everyday activity in the settings.
- **Opened:** the emoji at the head of what was opened: the sheet of a food, the plan at the end of the setup.
- **Logged and saved:** the food in its notice, the scales in the row of a weight.
- **Seen first:** the foods on the tray of the welcome screen, two at a time and now and then three, each when another is
  still at it. A tap on one plays its film. They go on until the next step is opened, the app is left, or nobody has touched
  or tipped the phone for 75 seconds.

Choosing and going on are two steps. A tap marks the option and plays its film; a button under it goes on, and cannot be
tapped before something is chosen. A setting that is a plain list of words still closes with the tap.

One list has one kind of picture. A thing has an emoji or a photo. What does something, such as scanning, a quick entry or a
new food, has an icon in ink and stands apart from
the things, as a button or as a row over the list.

One moves at a time, for three seconds at most, and a new one ends the one before; only the tray of the welcome screen is
outside of this, and its films take up to 4.2 seconds. The rows of a day, of the search and of a
recipe stand still, and with less motion all do.

## Why

`0031` let an emoji move at three moments only. The owner used it and found the app lifeless where it matters most: the
setup jumped to the next question before anything could answer, and in the drinks a line icon stood among the emoji.

- **A button after the choice** costs a tap in each of the three questions of the setup. It gives the film its time, and lets
  somebody change their mind before the question is gone.
- **The drinks in one sheet:** the amount stands under the drinks, so choosing one, its amount and logging it are one view in
  place of two, and the button that logs is the button after the choice.
- **Rows that stand still:** names and numbers are read there, and up to forty pictures would compete.
- **One at a time:** a web view draws such a film on its main thread.
- **The tray of the welcome screen** is the one picture that is there to be looked at: nothing on that page has to be read or
  compared, and the foods answer the phone as it is tipped. It is out of what a start loads.

`uiEmojiMoves` alone knows which place moves, but for the tray, whose foods are moved by `SetupTrayMotion`. A film stands in an `<img>`, because it has up to 400 elements whose names
would meet those of the page; that sees neither our theme nor our setting for less motion, so the build works its colours
out and the app decides whether the film or the still is shown.
