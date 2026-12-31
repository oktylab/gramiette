# 0010. The map of a place is downloaded

**Date:** 2026-12-29

**Status:** Accepted

## Decision

The phone draws its map itself with MapLibre GL JS in a style of our own, from vector tiles of OpenFreeMap (data of OpenStreetMap) and the height of the ground from Mapterhorn, both without a key or an account. From far away the map comes from the network. Closer than that it is drawn only from places a person has downloaded, a square of about 27 km with its streets, houses and hills, and nothing is loaded while somebody looks at the map or walks. A route can only be started where the map is on the phone; one that leaves it goes on.

## Why

Ready-made pictures of a map come in colours that are not ours and cannot show houses in height, the server of OpenStreetMap does not want to be used by apps, a native map would be a second kind of screen under a web page, and other services want a key, which an app with open source cannot keep. A map that is loaded as somebody walks costs their data, has holes where the signal is weak and tells two services every corner of the way, where one download tells them one square. The square is no larger because OpenFreeMap limits a download, and larger regions would need tiles of our own on a server. What is given up: a place nobody downloaded is only seen from far, a map gets old until it is downloaded again, and neither service promises to be there for ever.
