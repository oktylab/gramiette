# 0016. What stands there while a screen waits is drawn from the screen

**Date:** 2026-12-30
**Status:** Accepted

## Decision

Nobody writes how a card looks while its data is on the way. The build draws every page with sample data, without a browser,
and makes the grey shape of each place out of what was drawn: the same elements with the same classes, each text a bar, each
chart or photo a block. The shapes come with the app, one file for each language. A phone that has shown a place once
remembers it with this person's data, by the same function.

A part reads its data as if it were always there. The place around it waits, tells an error and tries again. That a page
shows its shape, says nothing in it and changes nothing beside its places is checked by a test that draws all pages, in both
languages, in a few seconds.

## Why

A shape written by hand is a second copy of every card. Each change of a layout makes it wrong, and nobody notices before
somebody waits.

Libraries that make shapes by themselves were looked at. One records them with a browser and has to be run again after a
change. Others measure sample data on the phone, which each place has to be given. In none did we find a check that a page
has no shape or an old one, and that check is what lets the screens change fast.

Measuring the drawn page was tried first, also here. It needed a browser, gave heights that were some pixels off, and was
right for one width only. Taking over the elements and classes leaves the size to the stylesheets.

## What it costs

The first time ever, a list is as long as that of the samples. The styles may pick elements only by what a shape keeps,
which a test holds.
