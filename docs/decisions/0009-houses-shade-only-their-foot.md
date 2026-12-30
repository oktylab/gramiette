# 0009. Houses shade only the line where they stand

**Date:** 2026-12-29
**Status:** Accepted

## Decision

This takes the place of the picture of the light in 0007 and 0008.

A house throws no shadow any more. Around each one lies a narrow band on the ground, made from the same outline as its
walls: dark along the line where they touch, and soft from there. The foot of the wall gets dark towards the same line. Where
the bands of two houses meet, only that of the nearer wall counts.

Each house has one of twelve colours, equally bright and with little colour in them, and its neighbours have others. By
night and by day they are different ones.

Every tile that was asked for is loaded to its end and kept, also when the map has moved on. What the graphics chip gets is
handed over only while the map draws our layer.

## Why

The picture of the light had a point for every two metres. From near its shadows were blots beside the houses, which seemed
to float, and it knew nothing of their round corners. The band is as exact as the house and costs far less to make.

One grey for all houses made a dense quarter one lump. The way stays the only thing in ink.

The map calls off tiles that are out of sight before they are there, so a quick look around kept nothing, and the way back
loaded all of it again.
