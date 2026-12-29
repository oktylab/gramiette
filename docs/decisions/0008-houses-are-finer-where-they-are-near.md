# 0008. Houses are finer where they are near

**Date:** 2026-12-29
**Status:** Accepted

## Decision

The houses stay ours, with one picture of the light for each tile (0007). Their bodies now come in three grades. A tile
loads as one body with hard edges, for the view from far. The part of it a finger zooms to is made again with round
corners and round roof edges, one small part at a time, and only what is on the screen is drawn, the nearest first.

The picture of the light also says how far each place is from the next wall and how high that wall is. From it the ground,
the walls and the roofs work out how much sky they see.

## Why

Round edges everywhere are about eight times as many triangles, and from far nobody sees them. A shadow alone left the foot of a
wall as bright as its top, so the houses did not seem to stand on the ground.
