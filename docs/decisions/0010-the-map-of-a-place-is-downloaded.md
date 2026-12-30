# 0010. The map of a place is downloaded, whole and once

**Date:** 2026-12-29
**Status:** Accepted

## Decision

This takes the place of the kept tiles in 0006 and 0009.

From far away the map comes from the network, as before. Closer than that it is drawn only from places a person has
downloaded: a square of about 27 km around the town or the spot somebody touches, or around the person, with its
streets, houses and hills. Nothing of it is loaded while somebody looks at the map or walks. A route can only be started
where the map is on the phone; one that leaves it goes on.

A place is made of small files, one for each layer and square, in the private folder of the web view. Two places that
overlap share the files between them. A new layer is a new entry in the settings of the map, and is then loaded for the
places somebody has already, without the rest.

Layers of the tiles that are never drawn are taken out before a tile is kept, which is two thirds of a dense city.

The page loads the tiles itself. The Android side only shows the notice, which keeps the app awake behind others.

## Why

A map that is loaded as somebody walks costs their data, has holes where the signal is weak, and tells two services every
corner of the way. One download tells them one square.

Both services allow it. OpenFreeMap asks for no more than 50 MB, 3,000 tiles and 4 at once for each download that a person
starts, so the square is no larger, and a very dense city ends earlier at its edge. Larger regions would need tiles of our
own on a server.

What is given up: a place nobody downloaded is only seen from far, and a map gets old until it is downloaded again.
