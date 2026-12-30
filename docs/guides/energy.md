# Energy

## What is measured and what is ours

**Source:** `src/config/settings/energy.ts`, `src/data/wiki/refs/`

What a person chooses is a setting, and every other number stands in the tables at the end of this page with its unit
and its source. The evidence, with how much of each paper was read, is in the wiki. Many papers were read as abstracts
only, and none of this is medical advice.

- Measured by others: the resting equations, energy per kg of tissue (Forbes, Hall 2008), how burn follows food and
  weight (Hall 2011, Polidori 2016), the lower limit of a believable burn (Bajunaid 2025).
- A number called "ours" is our own estimate, and no study gives it.

## The first guess

**Source:** `src/config/energy/burn.ts`, `src/config/energy/activity.ts`, `src/rules/energy/`

The activity levels are set so that Mifflin times the level meets the 2023 Dietary Reference Intakes (DRI), with training
in them, and a test holds every kind of day and number of training days against those equations. "Mostly in bed" is
ours and is not in the DRI. A factor set by hand replaces the level and the trainings in the burn; protein still follows
the trainings. Who once chose the DRI equations themselves got the factor that gives the same burn, when their database
was opened or their old export taken in. Until 7 logged days and 4 weigh-ins are there every screen calls the burn a first
estimate. A resting equation that already contains training, such as ten Haaf, counts it twice.

Once activities were recorded for four weeks, in three of them at least, what they add takes the place of the trainings
somebody said: their energy above rest, a day, less the 28 % the body saves elsewhere. Four weeks hold a normal week and
an odd one, and somebody who records in only one or two of them does not record what they do. What was no faster than
people walk counts only for who lies or sits most of the day, because the other levels have walking in them. Targets do
not follow by themselves: the next check-in proposes. No activity raises the food of its day.

What an activity takes is worked out for every hundred metres by their own speed and slope. On foot there is an equation
for walking and one for running, and the lower of the two counts: people change to a run where it takes less, so nobody
has to say which it was, and no number jumps. By bike it is a table by speed on the level, and the hill on top: downhill
gives back what uphill took, until nobody has to pedal.

## Burn and maintenance are two numbers

**Source:** `src/rules/energy/`

Burn falls by about a quarter of what is cut, within days, and comes back with the food. So someone on a diet burns less
than the intake that would hold their weight. `burn` is what is burned now, for showing. `maintenance` is what holds the
weight: plans and forecasts start from it.

## What the screens may say

**Source:** `src/contracts/energy.ts`, `src/rules/energy/`

- Weight, "down X kg", the line, the pace and the goal are `trendKg` and `trendKgPerWeek`. They come from the scale alone.
- Tissue (`tissueKg`) leans on the food log and the first guess, and stays inside the sums.
- Hidden water is said only when `hiddenSure`, with "about". The scale alone almost never settles it, and a tape can.
- Calories, kg a week, the date and the line ahead of a goal come from one plan. What a person set, kg a week, a day or
  kcal, stays as set. The pace before the limit of 800 kcal is shown by no screen.
- The calories are `advice.energy` with `advice.because`, on every screen. Another goal is asked for as a proposal.

Someone who logs 40 % too little once read "down 3.2 kg" while the scale had lost 1.6: food against the formula said fat,
and water was made up to explain the scale.

## Checking a change to the model

**Source:** `tests/sim/energy-bench.ts`

Simulated people live through 26 situations against the old rules. It is slow, so it is not part of the tests. Their body
is built on the same ideas as the model, so a good score shows the rules are consistent, not that they are true.

| To see | Run |
| --- | --- |
| the rules, old against new | `npx tsx tests/sim/energy-bench.ts 100` |
| whether telling the app about a day helps | `npx tsx tests/sim/energy-bench.ts 150 marks` |
| the chart, seen again with what came after | `npx tsx tests/sim/energy-bench.ts 60 past` |

## Numbers of the burn

**Source:** `src/config/energy/burn.ts`, `src/config/energy/forecast.ts`

| Number | What it is | From |
| --- | --- | --- |
| `BURN.palLying` | times resting energy, mostly in bed | ours, between 1.17 to 1.27 in people bound to a chair (sacn2011) and 1.40, the low end of sedentary lives (fao2001) |
| `BURN.palSitting`, `BURN.palMixed`, `BURN.palActive`, `BURN.palHeavy` | times resting energy: sitting all day, sitting and moving, on one's feet, hard work | set so that Mifflin times this meets the reference intakes of 2023 (drienergy2023) |
| `BURN.palTraining` | added to the level for each training day a week | set like the levels |
| `BURN.measuredFor` | days a body fat or tape value describes the person | ours |
| `BURN.window` | days the current pace looks back over | ours |
| `BURN.burnDrift` | kcal a day real burn wanders from one day to the next, one deviation | ours |
| `BURN.lifeChange` | kcal a day burn may have moved on a day marked "my life changed", one deviation | ours |
| `BURN.smoothPast` | past days of the chart are seen again with what came after, today's number never | ours |
| `BURN.guessError` | share of the first guess it may be wrong by, one deviation | ours, from how far formulas miss (oneill2023) |
| `BURN.logHabit` | share of the burn the log misses as a habit, one deviation, on top of the guess because what is learned is the burn as logged | ours, logs miss 10 to 25 % (zhang2021, bajunaid2025) |
| `OWN_FACTOR` | times resting energy, set by hand | from just under the least measured in people bound to a chair to the most that can be kept up, about 2.5 (sacn2011) |
| `FORECAST_DAYS_SHOWN` | days ahead the weight chart can look | ours, as far as it looks back |

## Numbers of moving

**Source:** `src/config/energy/activity.ts`

| Number | What it is | From |
| --- | --- | --- |
| `ACTIVITY_ENERGY.walking` | W for each kg by the speed in m/s: standing still, and what each power of the speed adds | looney2019level, 48 studies of standing and walking |
| `ACTIVITY_ENERGY.running` | the same for running | looney2023 |
| `ACTIVITY_ENERGY.walkingSlope`, `ACTIVITY_ENERGY.runningSlope` | W for each kg, m/s and slope, where 1 is 45 degrees, and how a way down gives some of it back and a steep one takes it again | looney2019slope for slopes of -0.40 to 0.45, looney2026 for -0.45 to 0.82, read as its preprint |
| `ACTIVITY_ENERGY.steepest` | the steepest slope both were measured on | the same two |
| `ACTIVITY_ENERGY.rest` | kcal for each kg and hour at rest, one MET | herrmann2024 |
| `ACTIVITY_ENERGY.joulePerKcal` | J in a kcal | by definition |
| `ACTIVITY_ENERGY.pedalling` | share of the energy that reaches the pedals | sidossis1992 measured 0.21 to 0.24 |
| `ACTIVITY_ENERGY.bicycleKg` | kg of the bicycle that goes up too | ours |
| `RECORDED.days`, `RECORDED.weeksOf4` | days recordings are read over, and in how many of the four weeks something must be recorded | ours |
| `RECORDED.step` | kcal a day the result is rounded to | ours |
| `RECORDED.trains` | seconds of a day faster than people walk that make it a day of training: a run for the bus is none | ours |
| `RECORDED.kept` | share of an activity that a day has more in the end | the body saves about 28 % elsewhere (Careau 2021) |
| `RIDING_MET` | riding on the level as a multiple of rest, by km/h, and between two of them in between; slower than the first, each metre takes what it does at the first, which is ours | herrmann2024 |

## Numbers of the check-in and the log

**Source:** `src/config/energy/checkIn.ts`, `src/config/energy/logging.ts`

| Number | What it is | From |
| --- | --- | --- |
| `CHECK_IN.settleDays` | days after a new goal in which water hides what tissue does | hallchow2011 asks for more than 28 for a fair estimate |
| `CHECK_IN.needDays`, `CHECK_IN.needWeighIns` | logged days and weigh-ins it needs | ours |
| `CHECK_IN.smallestStep` | kcal a day under which a change is not proposed | ours |
| `CHECK_IN.asPlanned` | kg a week either way that still count as planned, a scale says it no finer | ours |
| `CHECK_IN.boldness` | kcal a day of error that is taken to matter; more makes changes come faster | ours |
| `CHECK_INS_SHOWN` | the newest ones that are listed | more than a year of weeks |
| `LOGGING.lowDayShare` | share of the usual day, the median of 14, under which a day nobody marked is asked about | ours |
| `LOGGING.logError`, `LOGGING.fastError`, `LOGGING.gapError` | kcal a day may be off, one deviation: logged in full, marked as a fast, not logged in full | ours |

## Numbers of the limits

**Source:** `src/config/energy/limits.ts`

| Number | What it is | From |
| --- | --- | --- |
| `LIMITS.leastKcal` | kcal a day, the least any plan gives; below it a diet belongs in medical care | jensen2014 |
| `LIMITS.floorMale`, `LIMITS.floorFemale` | kcal a day under which a man or a woman gets a word: the bottom of what doctors usually prescribe | jensen2014 |
| `LIMITS.maxDeficit` | share of the maintenance from which a deficit gets a word | jensen2014 |
| `LIMITS.fastLoss` | % of body weight a week from which losing costs more muscle | issn2026 |
| `LIMITS.fastGain` | % of body weight a week from which gaining is mostly fat | helms2023 |
| `LIMITS.fatSupply` | kcal a day that a kg of body fat can give; a larger deficit gets a word | alpert2005, one calculation on old data |
| `LIMITS.taperWeeks`, `LIMITS.taperLeast` | weeks before the goal in which the pace eases off, and the share of it left at the goal | ours |
| `LIMITS.deficitNote` | kcal a day of deficit from which someone who trains gets a word: muscle gain stops there | murphy2022 |
| `LIMITS.lowEnergyFemale` | kcal a day for each kg of lean mass left after training, under which a lean woman gets a word | loucks2003 |
| `LIMITS.lowEnergyMale` | the same for a man | ours, lower than for women |

## Numbers of the food in a target

**Source:** `src/config/energy/macros.ts`

| Number | What it is | From |
| --- | --- | --- |
| `MACROS.trainsFrom` | training days a week from which the protein rules count someone as training | ours |
| `MACROS.fatAuto` | g of fat a day for each kg | ours, inside the usual range for lifters (iraki2019) |
| `MACROS.fatLeast`, `MACROS.fatMost` | least and most share of the energy from fat | efsa2010fats |
| `MACROS.saturatedMost` | most share of the energy from saturated fat | who2023sfa |
| `MACROS.fibrePer1000` | g of fibre for 1,000 kcal | the reference value of the US and Canada |
| `MACROS.fibreLeast` | g of fibre a day at least | efsa2010fibre, who2023carbs |
| `MACROS.fibreMost` | g of fibre a day that are asked for at most, however much is eaten | ours, for comfort |
| `MACROS.waterPerKg` | ml of water a day for each kg | a common habit and no proven rule |

## Numbers of tissue and water

**Source:** `src/config/energy/tissue.ts`, `src/config/energy/water.ts`

| Number | What it is | From |
| --- | --- | --- |
| `TISSUE.fatKcal`, `TISSUE.leanKcal` | kcal in a kg of body fat and of lean tissue | hall2008 |
| `TISSUE.forbes` | kg, how a change of weight splits between lean and fat | Forbes, in hall2008 |
| `TISSUE.buildKcal` | kcal to build a kg of tissue on top of what it holds | hall2011 |
| `TISSUE.burnPerKg` | kcal a day burn changes for each kg of body weight | hall2011, polidori2016 |
| `TISSUE.intakeFollow` | share of a change in food that burn follows within days | polidori2016, hall2011 |
| `TISSUE.followDays` | days it takes to follow | ours |
| `WATER.fastWater` | kg of water that comes and goes within days, one deviation | ours, near what men weighed daily showed (cheuvront2004) |
| `WATER.fastKeep`, `WATER.slowKeep` | share of the quick and of the slow water still there a day later | ours |
| `WATER.slowWater` | kg of water that builds up or leaves over weeks, one deviation | ours |
| `WATER.startWater` | g of water that leaves for each kcal eaten less, or comes for each one more | ours: early loss points to 1.6 (heymsfield2012), and half of it is used, see the rule on simulating |
| `WATER.startWaterDays`, `WATER.startWaterMost` | days that water takes to leave, and the most kg of it | ours |
| `WATER.trendFollow` | kg the weight line may move in a day by itself; more makes it follow the scale faster | ours |
| `WATER.scaleError`, `WATER.taggedError` | kg a scale is off, and the doubt added on a day marked with something that moves it | ours |
| `WATER.waistPerKg` | cm of waist for each kg of body fat | ours, from chi2022 and wong2025 |
| `WATER.waistError` | cm a tape is off, one deviation | ours, published values run from 0.7 to 15 (verweij2013) |

## Rules

### 1. No number is hidden in a formula

**Do:** Put a number a person would really choose in `ENERGY`, with its unit, range and wiki page, and any other in a file of `src/config/energy/`, with a row in the tables above for its unit and its source, or "ours" when it is our own estimate.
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
