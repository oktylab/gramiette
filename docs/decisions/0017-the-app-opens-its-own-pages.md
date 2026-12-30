# 0017. The app opens its own pages

**Date:** 2026-12-30
**Status:** Accepted

## Decision

Inside the app a page is opened by the app and not by the router of Next. One table says which screen stands at which
address. A tap changes the address and shows the screen in the same step, before anything else that is waiting. The code of
all pages is read ahead while the phone has nothing to do.

A change within a page, such as another day or another filter, still waits until the next content is ready, because a page
that flashes is worse than one that takes a moment.

Next still builds the pages, opens the app at any address, and leads from the setup into the app and back.

The map is made once and kept for some minutes after its page was left. While nobody sees it, it draws nothing.

## Why

The router of Next treats each change of page as something that can wait, and asks for a file before it opens one. With a
map loading, on a processor slowed down four times, another tab came after 1.5 to 4 seconds. There is no setting for it.

## What it costs

A page has two lines, its folder and its entry in the table. A test holds them together. The map keeps its memory a little
longer.
