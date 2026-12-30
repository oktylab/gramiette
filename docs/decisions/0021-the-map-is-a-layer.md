# 0021. The map that is drawn is a layer of its own

**Date:** 2026-12-30
**Status:** Accepted

## Decision

`src/map/` holds everything that draws with maplibre-gl, and nothing else may import that package. It knows a way, a place
and a colour. It knows no screen, no address and no text.

The tiles, heights and downloaded places it draws from are data and stand in `src/page/atlas/`.

`src/features/activity/` puts the map on the screen and loads it only when a map is shown.

## Why

The drawing had stood inside the feature of the activities, in a third of its files, so that whoever worked on a card of
that screen went through shaders. And one import from the wrong file put the largest package of the app into the first
page: that happened during this change, and only a count of the imports showed it.

The other choice, a package of its own, was dropped: the map uses the settings, the units and the ways of the app.
