# 0010. The map of a place is downloaded

**Date:** 2026-12-29

**Status:** Accepted

## Decision

The phone draws its map itself with MapLibre GL JS in a style of our own, from vector tiles of OpenFreeMap (data of OpenStreetMap) and the height of the ground from Mapterhorn, both without a key or an account. From far away the map comes from the network. Closer than that it is drawn only from places a person has downloaded, a square of about 27 km with its streets, houses and hills, and nothing of it is loaded while somebody looks at the map or walks. A route can only be started where the map is on the phone; one that leaves it goes on. The download goes block by block from the middle outwards, each block with its streets, houses and hills before the next, so that a download that was stopped leaves whole blocks that can be used. In the sheet, the ring of each card shows the share of the pieces of its own kind that are really on the phone, and the small picture in it fills with the same share; it is not the place that is downloaded but one of eight towns and eleven lands kept in `data/map/places.json`, another one and turned another way each time the sheet opens or shows another tile, and nothing is loaded for it. Before the download the hills are already there, low and faint, so that each tile looks like a place of its own.

## Why

Ready-made pictures of a map come in colours that are not ours and cannot show houses in height, the server of OpenStreetMap does not want to be used by apps, a native map would be a second kind of screen under a web page, and other services want a key, which an app with open source cannot keep. A map that is loaded as somebody walks costs their data, has holes where the signal is weak and tells two services every corner of the way, where one download tells them one square. The square is no larger because OpenFreeMap limits a download, and larger regions would need tiles of our own on a server. What is given up: a place nobody downloaded is only seen from far, a map gets old until it is downloaded again, and neither service promises to be there for ever.
