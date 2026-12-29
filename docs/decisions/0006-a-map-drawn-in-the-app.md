# 0006. The map is drawn in the app, from two open tile services

**Date:** 2026-12-29
**Status:** Accepted

## Decision

A route is shown on a map that the phone draws itself with MapLibre GL JS, a new dependency, in a style of our own. The streets,
water and houses come as vector tiles from OpenFreeMap (data of OpenStreetMap), the height of the ground from Mapterhorn. Both
work without a key or an account. Every tile that was seen is kept on the phone, up to 5,000 of them, and asked for from
there first. Without a connection and without a kept tile the way is drawn on plain ground.

The library is a megabyte, so it is loaded only when a map is opened. The names on the map use the typeface of the app.

## Why

Ready-made pictures of a map come in colours that are not ours, cannot show houses in height, and OpenStreetMap's own server
does not want to be used by apps. A native map view would be a second kind of screen under a web page. The other services
that serve vector tiles want a key, which an app with open source cannot keep.

What is given up: the services see which part of the map is asked for (`docs/privacy.md`), and neither promises to be there
for ever. Their addresses stand in one place, `src/config/map.ts`, and a route never depends on them.
