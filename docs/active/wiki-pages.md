# The wiki explains with drawings

**Started:** 2027-01-01

## Goal

Somebody who opens a page of the wiki sees how a thing works and does not have to read it out of a long text. Each page becomes a page of the app itself, with drawings and charts that explain, as the page about the technical view did that the owner liked. This plan waits: nothing of it starts before the owner says so.

## Sources

- The owner, 2027-01-01, in the conversation about the page that explains the technical view
- The page the owner liked, a local file outside the repository: .build/overhaul/send/technical-view-explained.html
- The format and the references of the wiki: `data/wiki/README.md`

## Requirements

- **R1.** Every page of the wiki is a page of the app: no Markdown file, and no HTML file either (the owner, 2027-01-01)
- **R2.** The code that turns Markdown into screens is gone (the owner, 2027-01-01)
- **R3.** All pages are done anew, the scientific ones too, and each explains its subject with drawings and charts (the owner, 2027-01-01)
- **R4.** A drawing is there to explain: no photos and no decoration, and people may be drawn where they help (the owner, 2027-01-01)
- **R5.** The drawings are not made in 3D as a rule, and Blender is not used (the owner, 2027-01-01)
- **R6.** The technical view has a page that explains every chart and everything in it and on the map: each dot, line, bar, ring, gap and number, what it is, how it is recorded and how it is calculated (the owner, 2027-01-01)
- **R7.** The pressure is explained as fully as the other charts, with how it is calculated (the owner, 2027-01-01)
- **R8.** No page uses a name the reader was not told the meaning of, as "your line" was (the owner, 2027-01-01)
- **R9.** The words are simple and few: no clutter, no filler words, no em dashes (the owner, 2027-01-01)
- **R10.** A lead agent of its own does this work with agents under it, and not the one that leads the other work (the owner, 2027-01-01)
- **R11.** The research and its sources stay, and only how they are shown is new (approved by the owner, 2027-01-01)
- **R12.** Two pages come first, the technical view and one scientific page, and the owner judges them before any other page is made (approved by the owner, 2027-01-01)

## Open questions

- The owner: when does this start? Until then every task waits.
- The owner: does the technical view get a small button that opens its page?

## Tasks

- [ ] T1. A page of the app can hold words, drawings, charts and sources together, in every language and look of the app (R1, R4, R5, R11)
  - Read: the whole feature of the wiki with its tests, how its pages are listed, searched, linked and cited, everything outside it that opens a page or checks one, how the charts and the drawings of the app are made, and the guides on design, data and the front end
  - Prove: in the running app, what a page costs at the start and when it opens, and how the charts of the app look inside a page in dark and light, with large text and on a small phone
  - Decide: how a page is written so that its words stand once for each language and its drawings only once, how search, links and sources go on working, what kinds of drawings there are and when each one is right, and how a chart in a page stays the same as the one in the app
  - Found:
- [ ] T2. The technical view and one scientific subject are each understood by somebody who knows nothing about them, and the owner has judged both (R3, R4, R5, R6, R7, R8, R9, R12)
  - Read: the page the owner liked, the technical view as it is by then with everything it draws in the charts and on the map, how each of its numbers is recorded and worked out, and the scientific page that is chosen with every source it cites
  - Prove: that each mark the technical view can draw is found in its page and nothing in the page is missing in the app, that each sentence agrees with what the app really does, and how both pages look on a phone in each language
  - Decide: which scientific subject shows best whether the way of drawing works, what is said by a drawing and what by words, and what the owner's judgement changes for all other pages
  - Found:
- [ ] T3. Every other subject of the wiki is explained in the way the owner approved (R3, R4, R5, R8, R9, R10, R11)
  - Read: what the owner said about the first two pages, every page of the wiki in both languages, and every reference each one cites
  - Prove: for each page that no claim, number or source got lost or changed, that what it says about the app is still true, and that its drawings show what the source says and no more
  - Decide: what in each subject is hard to understand and which drawing makes it clear, which pages need none, and how the agents share the pages so that all look as if one person had made them
  - Found:
- [ ] T4. Nothing of the old way of writing pages is left (R1, R2)
  - Read: everything that reads, checks, lists, packs or describes the pages of the wiki, in the app, the tools, the tests and the guides
  - Prove: that every address of a page, every link into the wiki and the search still lead to the right place, and that the app built for the phone opens each page without a network
  - Decide: which checks of the old format are still needed for the new one, and what the guides have to say about writing a page
  - Found:

## Done when

The owner has opened the pages on a phone and said yes. Every subject the wiki had is there in each language with all its sources, the technical view has its page, no page is a Markdown or HTML file, and `npm run check` and all tests pass.
