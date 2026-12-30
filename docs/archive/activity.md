# Activity

**Written:** 2026-12-29. **Status:** ended on 2026-12-30. The ways, the map and the recording are in the app; the gym, the counted
sets, the rounds, the lengths and the treadmill were taken out again (decision 0011). **Baseline:** 1dd5692.

## Goal

Somebody starts a walk, a ride or the gym with one tap, sees what they do drawn above the numbers, and finds it again in
their week and in what they burn. The design is agreed: one layout for every kind, a picture on top and one panel below,
the main button always at the same place. Food keeps its place, and logging it works while an activity runs.

## Decisions

| Question | Decision | Why |
| --- | --- | --- |
| Where it lives | Its own tab, in the place of the library | It is started often, and the library is opened rarely |
| The library | A second list in Add, beside what was eaten lately; the page to tidy up is reached from You | Foods are looked for when something is added |
| Starting | The tab is the start: one kind chosen, one button | Nobody should pass a second screen to go for a walk |
| Kinds | Six ways to record: a route, sets with weight, counted sets, rounds, lengths, a treadmill | Each has a picture, numbers and a main button of its own |
| Data | One table (decision 0005) | One thing to a person is one row |
| Map | OpenStreetMap in the app's own ink, with houses and hills; kept on the phone once seen | No photos, no colours, no key, and a known way is there without a network |
| Recording | By the phone itself, with a notice that stays | A page stops when the screen goes dark |
| Energy | From published formulas, above rest, and never added to the food of the day | The burn learned from food and weight has it in already |
| Days | Nothing is planned ahead, neither food nor activities; any day before can be added to and changed | What was forgotten is added later, and a plan nobody follows only makes every screen harder |
| Training days | Asked on the first day; what was recorded takes their place once there are four weeks of it | A guess is needed until something better is known |
| Words on the screens | Names and numbers, and no sentence that explains | A screen that needs a sentence is changed until it needs none |
| Finishing | Always finishes and saves, with Keep going for a slip and Delete in the three dots | Nobody has to argue with the app about what counts |
| Where somebody is | The dot is there from the first screen to the last; faint, blinking and inside a circle while the phone is not sure, with a beam where they face | What is seen needs no words, and nothing disappears when Start is tapped |
| The hand on the map | Two fingers turn, lean and zoom at any time, one button brings it back; 3D, names and colours are in its own sheet | People know it from every other map |
| Heart rate | Not shown | Nothing in the app measures it, and a made-up number is worse than none |

## Tasks

In this order: each stands on the ones before it. Each ends with every check and every test, a phone of an older version
opened, a look at the screens it changed, and its line in the changelog.

1. **The activity is a fact of the diary.** Read how a body reading goes from its contract to its table. An activity can be
   started, saved again after each set, paused, finished, corrected, deleted and brought back, and only one runs at a time.
   Prove that wrong values are refused on both sides of each limit, that lists never read the lines of the routes, and that
   an export and a backup hold it and bring it back.
2. **The numbers are right.** Read the studies on the cost of walking, running, cycling and the rest before writing a
   formula, and note how much of each was read. Work out distance, climb, moving time, kilometres and energy from what a
   phone really records: jumps, standing still, gaps. Prove each with a route whose length is known by hand.
3. **Room for the tab.** The foods and recipes of a person stand in Add beside the recent ones, starred ones first, and
   nothing that could be done in the library is lost. Prove that each address the library had still leads somewhere.
4. **The activity tab.** Every kind can be started, paused, finished and undone, with its picture, its numbers and its
   button, and is there after the app was closed in the middle. Look at it at 320 and 390 pixels, on a wide screen, in both
   languages and themes, and with large text.
5. **The map.** Roads, water, houses and hills in ink on both themes, the way always on top, north up while recording.
   What was seen once shows without a network, and without any map the way is still drawn. Say on the privacy page what the
   server of the map learns, and name it where licences are named.
6. **Recording by the phone.** The places come with the screen off, in a pocket, for hours. Prove that a stopped app loses
   none that were written, that a refused permission still counts the time, and that nothing runs once it is finished. Read
   what the current Android asks of an app that does this.
7. **Looking back.** One page for every kind: the picture, one number, one sentence, height and speed under each other, the kilometres,
   and at the end Edit and Delete. No cutting and no file for other apps: the owner found them needless.
8. **One picture with food.** Today shows what was done, in one quiet line. Progress splits the burn in three. What was
   recorded takes the place of the training days, and the simulation of the energy model gets no worse in an ordinary
   situation. Raise the version of the estimate.
9. **The few settings.** Speaking each kilometre, a screen that stays on, and intervals. All off at first.
10. **Said and shown.** Wiki pages in both languages, each claim with a source that was opened: what an activity burns, how
    a phone measures a way, and why the food of the day stays the same.
11. **On a phone.** The built app on a real Android phone: a walk with the screen off, a gym session with the app
    closed in the middle, and a map without a network. What could not be tried is said.

## Not part of this

Plans for the gym, records and muscle groups, steps, health services, heart rate straps, maps loaded ahead for a whole
region, sharing and friends.
