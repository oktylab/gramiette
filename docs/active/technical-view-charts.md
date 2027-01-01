# The charts show who said what

**Started:** 2027-01-01

## Goal

Somebody who opens the technical view sees two things apart: what each sensor of the phone said over time, all of it, and what the app worked out from all of them together. Today the two are mixed: the charts of speed and height lay the values of GPS behind the result of the app, although that result comes from several sources, and the chart of GPS shows only how accurate it was. This plan waits: nothing of it starts before the owner says so.

## Sources

- The owner, 2027-01-01, in the conversation about the charts of the technical view
- A recording of the owner's phone of 2027-01-01, kept outside the repository. GPS gave with every place its accuracy, speed and height, each of the two with its own accuracy, and a direction only with 23 of 620 places. The network gave place, accuracy and height, and neither speed nor direction. The steps gave only steps, and the compass only how the phone was turned

## Requirements

- **R1.** What a sensor said and what the app worked out are two groups that nobody can confuse (the owner, 2027-01-01)
- **R2.** Each sensor shows all its data over time: GPS its accuracy, speed, height and whatever else it gives, and in the same way the network, the steps, the compass and the air pressure (the owner, 2027-01-01)
- **R3.** The speed and the height of the app are shown as its own results, worked out from several sources, and not as if GPS alone were behind them (the owner, 2027-01-01)
- **R4.** The kind of chart is thought about for each kind of data, and not one kind taken for all (the owner, 2027-01-01)
- **R5.** Nothing stands in the technical view that the owner does not need (the owner, 2027-01-01)
- **R6.** Every sensor the phone has is shown from the start of a recording (the owner, 2027-01-01)
- **R7.** Both sensors for steps stay in one chart with one number (approved by the owner, 2027-01-01)

## Open questions

- The owner: how does one sensor show several values? One chart for each sensor, where a tap chooses the value, was proposed and is not approved: the owner thinks there may be something better.
- The owner: which chart is right for each kind of data?
- The owner: the steps give no speed. Is a pace worked out from them wanted, and does it then stand with the results of the app?
- The owner: when do the charts get their turn? Every task waits for that go.

## Tasks

- [ ] T1. It is known what every sensor gives and what each result of the app is made of (R2, R3)
  - Read: everything a recording keeps from each sensor, what Android says each value means, how the app works out the way, the speed and the height, and what the technical view shows of all this today
  - Prove: with real recordings of more than one phone, how often each value comes, how often it is missing and how far it can be trusted, and which sources really reach each result by then
  - Decide: which values tell somebody something and which are only noise, and which belong to a sensor and which to the app
  - Found:
- [ ] T2. The owner has seen ways to show each kind of data and has chosen (R1, R4, R5, R7)
  - Read: what T1 found, the guide on design, the charts the app has, and how others show many values of many sensors on a small screen
  - Prove: with pictures made from a real recording, in dark and light and on a small phone, how each way looks with little data, with much of it and with gaps
  - Decide: with the owner, the chart of each kind of data, how the two groups are told apart, how several values of one sensor are reached, and what is left out
  - Found:
- [ ] T3. The technical view shows both groups in the way the owner chose, while recording and afterwards (R1, R2, R3, R4, R5, R6, R7)
  - Read: what the owner chose, the whole technical view with its tests, how the data reaches it while a way is recorded, from a saved one and from a file, and the plan on the pages of the wiki, which explains every chart
  - Prove: that each chart agrees with what the recording holds, that what the phone says reaches the screen while it records, on a phone and not only in a browser, and that a long recording stays smooth
  - Decide: what happens to old activities that lack some of the data, and to a sensor the phone does not have or that says nothing
  - Found:

## Done when

The owner has looked at the technical view on a phone, while recording and afterwards, and said yes. For every value it is clear whether a sensor said it or the app worked it out, and `npm run check` and all tests pass.
