# Energy

What the numbers in `src/rules/energy/` and the energy service rest on. What a person chooses is a setting in
`src/config/settings/energy.ts`; every other number is a constant in `src/config/energy/`, one file per subject.
The evidence, with how much of each paper was read, is in the wiki and its sources, `src/data/wiki/refs/`.

## What is measured and what is ours

- **Measured by others:** the resting equations, energy per kg of tissue (Forbes, Hall 2008), how burn follows
  food and weight (Hall 2011, Polidori 2016), the lower limit of a believable burn (Bajunaid 2025).
- **Our own estimate, no study gives it:** `palLying`, `startWater`, `startWaterMost`, `waistPerKg`, `lifeChange`,
  `logHabit`, `trendFollow`, `lowDayShare`, `measuredFor`, `lowEnergyMale`, and the doubts of the model (`logError`, `gapError`, `slowWater`).
- Many papers were read as abstracts only. This is not medical advice.

## The first guess

The activity levels are set so that Mifflin × level meets the 2023 Dietary Reference Intakes, and training is in
them (0.02 a day of the week). `tests/rules/energy/burn.firstGuess.test.ts` holds every kind of day and number of training
days against those equations. "Mostly in bed" (1.3) is our own estimate between two measured ones (`palLying` in
`src/config/energy/burn.ts`), and is not in the DRI. A factor set by hand (`profiles.activity_factor`, 1.1 to 2.5) replaces the
level and the trainings in the burn; protein still follows the trainings. The estimate could once
come from the DRI equations themselves; who had chosen that got the factor that gives the same burn (`driFactor.ts`), once,
when the database is opened or an old export is taken in. Until 7 logged days and 4 weigh-ins are there every
screen calls the burn a first estimate (`burnBasis.ts`). A resting equation that already contains training, such as ten
Haaf, counts it twice.

Once activities were recorded for four weeks, in three of them at least, what they add takes the place of the trainings
somebody said (`recordedBurn.ts`): their energy above rest, a day, less the 28 % the body saves elsewhere. What was no faster than people walk counts
only for who lies or sits most of the day, because the other levels have walking in them. Targets do not follow by themselves: the
next check-in proposes. No activity raises the food of its day.

What an activity takes is worked out for every hundred metres by their own speed and slope (`activityKcal.ts`). On foot there is
an equation for walking and one for running, and the lower of the two counts: people change to a run where it takes less,
so nobody has to say which it was, and no number jumps. By bike it is a table by speed on the level, and the hill on top:
downhill gives back what uphill took, until nobody has to pedal.

## Burn and maintenance are two numbers

Burn falls by about a quarter of what is cut, within days, and comes back with the food. So someone on a diet
burns less than the intake that would hold their weight. `burn` is what is burned now, for showing.
`maintenance` is what holds the weight: plans, forecasts and the maintenance week start from it.

## What the screens may say

- **Weight, "down X kg", the line, the pace, the goal:** `trendKg` and `trendKgPerWeek`. They come from the
  scale alone (`trend.ts`).
- **Tissue** (`tissueKg`, `rate.kgPerWeek`) leans on the food log and the first guess. It stays inside the sums.
- **Hidden water:** only when `hiddenSure`, with "about". The scale alone almost never settles it; a tape can.
- **The goal:** kcal, kg a week, the date and the line ahead come from one plan (`planFor`, and `forecast.ts`
  for the days to come). What a person set (`OwnPace`: kg a week, a day or kcal) stays as set. `pace.kgPerWeek` is before
  the limit of 800 kcal: no screen shows it.
- **The calories:** `advice.energy` with `advice.because`, on every screen. Another goal goes through `proposeFor`.

Someone who logs 40 % too little once read "down 3.2 kg" while the scale had lost 1.6: food against the formula
said fat, and water was made up to explain the scale.

## Checking a change to the model

`tests/sim/energy-bench.ts` runs simulated people through 26 situations against the old rules. It is slow, so it
is not part of the tests:

    npx tsx tests/sim/energy-bench.ts 100          # rules, old against new
    npx tsx tests/sim/energy-bench.ts 150 marks    # does telling the app about a day help
    npx tsx tests/sim/energy-bench.ts 60 past      # the chart, seen again with what came after

The simulated body is built on the same ideas as the model, so a good score shows the rules are consistent,
not that they are true.

## Rules

### 1. No number is hidden in a formula

**Do:** Put a number a person would really choose in `ENERGY`, with its unit, range and wiki page, and any other in a file of `src/config/energy/`, with its unit and source in one line, or "ours" when it is our own estimate.
**Why:** A number in the middle of a formula says neither what it means nor where it comes from, and a setting nobody changes only makes the screens longer.

### 2. A change to the model is simulated before it ships

**Do:** Run the simulation before and after, read each situation and not only the mean, and drop the change if an ordinary situation gets worse.
**Why:** Expecting 1.6 g of water per kcal had the best mean, and misled people whose water did not leave; half of it costs them almost nothing.

### 3. Raise the version when the estimate changes meaning

**Do:** Raise `MODEL_VERSION` in the same edit as any change to what burn, maintenance or tissue mean.
**Why:** It is stored with each check-in, and without it an old check-in cannot be told from one made by other rules.

### 4. Today's numbers never see the future

**Do:** Use the look-back only for past points of the chart, and take every number the check-in uses from the forward walk.
**Why:** The look-back rewrites the past, so a decision based on it could not be explained by what was known that day.

### 5. A person's weight comes from the scale

**Do:** Show and judge weight by `trendKg`, and never let food, burn or the first guess into `trend.ts`.
**Why:** Most logs miss food, and a loss worked out from such a log is good news that is not true.

### 6. Doubt is not dropped in silence

**Do:** Keep a day that looks half logged, with more doubt, and return its date so the screen can ask.
**Why:** The same small day is a forgotten dinner for one person and a real fast day for another, and only they know.

### 7. Losing never means a surplus

**Do:** Hold at maintenance when the least food would put the target above it.
**Why:** A limit that is higher than the burn would make somebody gain on a diet the app made.

### 8. Notes inform, limits warn

**Do:** Make a worry a note in the advice, and a limit a `warning` of the plan with its figure, never a block and never a question. Two things hold: 800 kcal a day (`leastKcal`), and people who must not diet (under 18, pregnant, breastfeeding, underweight). A goal without a pace of its own, as every one in an older database, is held by all limits (`plan.limit`), until its pace is chosen.
**Why:** An adult who is refused leaves for an app that says nothing, and one who is told can decide. Nobody was told in an update.

### 9. A corrected fact is no check-in

**Do:** Save what the plan rests on through `profile.correct`: a target that came from the plan follows in full, at once (`correctedTargets`). One that was typed (`isOwnTarget`) stays, and the new number is offered.
**Why:** A man who corrected his heavy work to a desk kept a target of 3,120 kcal over a burn of 2,970.
