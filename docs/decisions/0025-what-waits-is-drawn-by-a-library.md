# 0025. What waits is drawn by a library

**Date:** 2026-12-30
**Status:** Accepted

## Decision

`react-loading-skeleton` draws every grey bar, in exactly version 3.5.0. It is used as it is, with one theme in
`ShellAppProvider`. Our own part is `UiWaiting`, which shows the grey shape, an error with another try, or the old content
while new content comes.

Nothing is measured, remembered or drawn by the build for it.

## Why

The shapes before were pictures of the finished pages, made by the build and learnt on the phone. They fitted better, and
took 25 files and 11 kB for each language. The owner wanted something simple that others look after.

A bar takes the height of the text around it, so our real parts carry the bars and few heights are typed. Other
libraries remember shapes on the phone, want each one drawn by hand or bring a theme of their own. The pulse of Tailwind
would save 1 kB and needs a component of ours.

In March 2026 somebody put malicious code into the repository of the library. By its maintainer's word it never reached
npm, and 3.5.0 is from 2024. So the version is fixed, and a newer one is read before it is taken.
