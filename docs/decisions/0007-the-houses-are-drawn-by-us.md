# 0007. The houses on the map are drawn by us

**Date:** 2026-12-29
**Status:** Accepted

## Decision

The map of 0006 keeps drawing the ground, the roads and the names. The houses in 3D are a layer of our own: beside the
page, the houses of one tile become one body with rounded roof edges and one small picture of the light between them. The
ground, the walls and the roofs all read their shadow from that picture.

Three small libraries that came with MapLibre anyway are now dependencies of ours: `@mapbox/vector-tile` and `pbf` read a
tile, `earcut` fills a roof with triangles.

## Why

MapLibre's own houses have hard edges and one flat colour for each wall, throw no shadow and share no light with the
ground, so they looked put onto the map and not standing in it. Shadows painted onto the ground alone did not help: they
fell on no other house. Shadows worked out anew for each picture would cost a phone its battery on a long walk; the sun of
this map never moves, so they are worked out once for each tile.
