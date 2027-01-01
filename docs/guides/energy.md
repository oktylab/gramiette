# Energy

## The first guess of the burn

**Source:** `src/shared/calculations/energy/`, `src/shared/config/energy/burn.ts`

- The activity levels are set so that Mifflin times the level meets the Dietary Reference Intakes of 2023, with training in them; a test holds every kind of day and number of training days against those equations. "Mostly in bed" is ours. A factor set by hand replaces the level and the trainings in the burn, while protein still follows the trainings. A resting equation that already contains training, such as ten Haaf, counts it twice.
- Once activities were recorded for four weeks, in three of them at least, what they add takes the place of the trainings somebody said: their energy above rest, a day, less the 28 % the body saves elsewhere. What was no faster than people walk counts only for who lies or sits most of the day, because the other levels have walking in them.
- No activity raises the food of its day: the burn that is learned from food and weight has it in already.
- A day that looks unfinished is asked about and shown, and counts in no average somebody reads, on Progress and in the check-in alike, until they say that it was all. The burn still learns from it, with more doubt.
- An activity is added up over stretches of 100 m, each with its own speed and slope, because the cost does not grow evenly with the speed. On foot the lower of the walking and the running equation counts: people change to a run where it takes less, so nobody has to say which it was, and no number jumps. By bike it is a table by speed on the level, and the hill on top.

## Burn and maintenance are two numbers

**Source:** `src/shared/calculations/energy/`

Burn falls by about a quarter of what is cut, within days, and comes back with the food, so someone on a diet burns less than the intake that would hold their weight. `burn` is what is burned now, for showing; `maintenance` is what holds the weight, and plans and forecasts start from it.

## Simulating a change

**Source:** `tests/sim/energy-bench.ts`

Simulated people live through 26 situations against the old rules. Their body is built on the same ideas as the model, so a good score shows that the rules are consistent, not that they are true. It is slow, and no part of the tests.

| To see | Run |
| --- | --- |
| The rules, old against new | `npx tsx tests/sim/energy-bench.ts 100` |
| Whether telling the app about a day helps | `npx tsx tests/sim/energy-bench.ts 150 marks` |
| The chart, seen again with what came after | `npx tsx tests/sim/energy-bench.ts 60 past` |

## Numbers

**Source:** `src/shared/config/energy/`, `src/backend/config/energy/`, `data/wiki/refs/`

A word such as hall2008 is a study in the references of the wiki, which say how much of it was read; many were read as abstracts only. A number without one is our own estimate, and no study gives it. "Deviation" is one standard deviation.

| Number | What it is, with its unit | From |
| --- | --- | --- |
| `BURN.palLying` | times resting energy, mostly in bed | between 1.17 to 1.27 in people bound to a chair (sacn2011) and 1.40, the low end of sedentary lives (fao2001) |
| `BURN.palSitting`, `BURN.palMixed`, `BURN.palActive`, `BURN.palHeavy`, `BURN.palTraining` | times resting energy: sitting all day, sitting and moving, on one's feet, hard work; and what each training day a week adds | set so that Mifflin times this meets drienergy2023 |
| `BURN.measuredFor`, `BURN.window` | days a body fat or tape value describes the person; days the pace of now looks back over | |
| `BURN.burnDrift`, `BURN.lifeChange` | kcal a day real burn moves from one day to the next, and on a day marked "my life changed", deviations | |
| `BURN.smoothPast` | past days of the chart are seen again with what came after, the number of today never | |
| `BURN.guessError` | share of the first guess it may be wrong by, a deviation | near how far formulas miss (oneill2023) |
| `BURN.logHabit` | share of the burn the log misses as a habit, a deviation, on top of the guess because what is learned is the burn as logged | logs miss 10 to 25 % (zhang2021, bajunaid2025) |
| `BURN.otherGuess` | times the first guess, for a second run that shows how much of the burn still is the guess | |
| `BURN.burnLeast`, `BURN.burnMost` | kcal a day, the limits of what a burn is believed to be, whatever the scale says | |
| `BURN.elevation`, `BURN.kcalPerMj` | m above the sea and kcal in a MJ, for the formula of what people of a size burn | the second by definition |
| `BURN.shortLogDays`, `BURN.shortLogWithin` | days known and kcal a day of doubt from which a burn too low to believe says that the log is short | |
| `OWN_FACTOR` | times resting energy, set by hand | from under the least in people bound to a chair to the most that can be kept up, about 2.5 (sacn2011) |
| `LIFE_STAGE_KCAL` | kcal a day on top of the first guess, by trimester and by half of the first year of nursing | healthcanada2023, drienergy2023 for nursing |
| `ENERGY_DAYS` | days: of food, scale and tape the burn is worked out from, ahead in the chart, asked whether the log is whole, read for eating too little; and check-ins shown | |
| `ADVICE.withinDoubt`, `ADVICE.plannedSteps`, `ADVICE.settlingDoubt` | how much of the doubt of the burn, and how many of the smallest steps while the weight goes as planned, a change has to pass; and how much of the doubt in the first days of a goal | |
| `ADVICE.fastTimes`, `ADVICE.fastShare` | times the planned pace, and share of body weight a week: who loses faster than both loses too fast | |
| `ADVICE.scaleStill`, `ADVICE.tissueGoes` | shares of the planned loss: when the scale shows less than the first and the tissue lost more than the second, water hides the loss | |
| `ADVICE.underBurnKcal`, `ADVICE.lowEnergyFat` | kcal a day under the burn that count as a diet; and % of body fat from which nobody is told that they eat too little | |
| `ESTIMATE.oddFrom`, `ESTIMATE.waistDrift` | deviations from which a reading is doubted more the odder it is; and cm the waist drifts a day beside the weight | |
| `ESTIMATE.gapDays`, `ESTIMATE.gapNeeds` | days on either side whose food stands in for a day not logged, and how many of them must be logged, else all days count | |
| `ESTIMATE.paceNeeds`, `ESTIMATE.scaleNeeds`, `ESTIMATE.leastSpan` | days with food, weigh-ins, and days from first to last that a pace needs | |
| `ACTIVITY_ENERGY.walking` | W for each kg by the speed in m/s: standing, and what each power of the speed adds | looney2019level, 48 studies |
| `ACTIVITY_ENERGY.running` | the same for running | looney2023 |
| `ACTIVITY_ENERGY.walkingSlope`, `ACTIVITY_ENERGY.runningSlope`, `ACTIVITY_ENERGY.steepest` | W for each kg, m/s and slope, where 1 is 45 degrees, how a way down gives some of it back and a steep one takes it again; and the steepest slope both were measured on | looney2019slope for -0.40 to 0.45, looney2026 for -0.45 to 0.82, read as its preprint |
| `ACTIVITY_ENERGY.rest` | kcal for each kg and hour at rest, one MET | herrmann2024 |
| `ACTIVITY_ENERGY.joulePerKcal`, `ACTIVITY_ENERGY.gravity` | J in a kcal, and m/s² of the pull of the earth | by definition |
| `ACTIVITY_ENERGY.pedalling` | share of the energy that reaches the pedals | sidossis1992 measured 0.21 to 0.24 |
| `ACTIVITY_ENERGY.bicycleKg` | kg of the bicycle that goes up too | |
| `RIDING_MET` | riding on the level as a multiple of rest, by km/h; slower than the first, each metre takes what it does at the first, which is ours | herrmann2024 |
| `RECORDED.days`, `RECORDED.weeksOf4`, `RECORDED.step` | days recordings are read over, in how many of four weeks there must be one, and kcal a day the result is rounded to | |
| `RECORDED.trains` | seconds of a day faster than people walk that make it a day of training: a run for the bus is none | |
| `RECORDED.kept` | share of an activity that a day has more in the end | the body saves about 28 % elsewhere (Careau 2021) |
| `CHECK_IN.settleDays` | days after a new goal in which water hides what tissue does | hallchow2011 asks for more than 28 for a fair estimate |
| `CHECK_IN.needDays`, `CHECK_IN.needWeighIns` | logged days and weigh-ins it needs; until then every screen calls the burn a first estimate | |
| `CHECK_IN.smallestStep`, `CHECK_IN.noticeableGap` | kcal a day under which no change is proposed, and share of the target from which the days eaten over or under it are named | |
| `CHECK_IN.asPlanned`, `CHECK_IN.holdsKg` | kg a week either way that still count as planned, as a scale says it no finer, and under which a weight holds | |
| `CHECK_IN.boldness` | kcal a day of error that is taken to matter; more makes changes come faster | |
| `LOGGING.lowDayShare`, `LOGGING.usualDays`, `LOGGING.usualNeeds` | share of the usual day under which an unmarked day is asked about; the days before whose median is the usual day, and how many must be logged, else the target counts | |
| `LOGGING.lowEnergyNeeds`, `LOGGING.sessionKcal` | logged days it takes to say that someone eats too little, and kcal a day of training takes in that sum | |
| `LOGGING.logError`, `LOGGING.fastError`, `LOGGING.gapError` | kcal a day may be off, deviations: logged in full, marked as a fast, not logged in full | |
| `LIMITS.leastKcal` | kcal a day, the least any plan gives; below it a diet belongs in medical care | jensen2014 |
| `LIMITS.floorMale`, `LIMITS.floorFemale` | kcal a day under which a man or a woman gets a word: the bottom of what doctors usually prescribe | jensen2014 |
| `LIMITS.maxDeficit`, `LIMITS.deficitNote` | share of the maintenance from which a deficit gets a word, and kcal a day of it from which who trains does, as muscle gain stops there | jensen2014, murphy2022 |
| `LIMITS.fastLoss`, `LIMITS.fastGain` | % of body weight a week from which losing costs more muscle, and gaining is mostly fat | issn2026, helms2023 |
| `LIMITS.fatSupply` | kcal a day that a kg of body fat can give; a larger deficit gets a word | alpert2005, one calculation on old data |
| `LIMITS.taperWeeks`, `LIMITS.taperLeast` | weeks before the goal in which the pace eases off, and the share of it left at the goal | |
| `LIMITS.lowEnergyFemale`, `LIMITS.lowEnergyMale` | kcal a day for each kg of lean mass left after training, under which a lean person gets a word | loucks2003 for women; ours and lower for men |
| `LIMITS.dayLeast` | share of the target a day keeps at least when days of the week eat differently | |
| `PACE.range`, `PACE.usual` | % of the weight a week: the slowest and the fastest of each goal, which are ours, and what easy, normal and fast stand for | issn2026 and garthe2011 for losing, helms2023 for gaining |
| `PACE.own`, `PACE.step` | what a pace of one's own may ask for, in kg a week and kcal a day, and how far one tap on the plus goes | |
| `PACE.sameKg`, `PACE.reachedKg` | kg around the goal that count as the same weight when it is chosen, and as reached at a pace of one's own: half of what a scale shows | |
| `PACE.leastBmi` | kg/m² under which nobody is helped to lose | the limit of underweight of the WHO |
| `PACE.daysAhead` | days a forecast looks ahead at most | |
| `PROTEIN_RATES`, `MACROS.trainsFrom` | g of protein a day for each kg, of lean mass or of weight, by what the goal does to the energy and who trains; and from how many training days a week someone does, which is ours | helms2014 and refalo2025 for a deficit, morton2018 for the rest |
| `MACROS.proteinLeast` | g of protein a day for each kg of weight that nobody goes below | the reference value for adults |
| `MACROS.proteinLeastOld`, `MACROS.oldFrom` | the same from this age in years on | bauer2013 |
| `MACROS.proteinForTwo` | g of protein a day more from the second trimester on and while nursing | near the reference values |
| `MACROS.fatAuto`, `MACROS.fatSqueezed` | g of fat a day for each kg, and what stays when protein and fat do not fit into the energy | iraki2019, the first inside its usual range |
| `MACROS.fatLeast`, `MACROS.fatMost` | shares of the energy from fat | efsa2010fats |
| `MACROS.saturatedMost` | most share of the energy from saturated fat | who2023sfa |
| `MACROS.fibrePer1000`, `MACROS.fibreLeast`, `MACROS.fibreMost` | g of fibre for 1,000 kcal, at least a day, and the most that is asked for, which is ours, for comfort | the US and Canada; efsa2010fibre and who2023carbs |
| `MACROS.waterPerKg` | ml of water a day for each kg | a common habit and no proven rule |
| `MACROS.waterMale`, `MACROS.waterFemale`, `MACROS.waterPregnant`, `MACROS.waterLactating` | ml of water a day at least, and what a pregnancy and nursing add | efsa2010water |
| `MACROS.waterTraining`, `MACROS.waterLeast`, `MACROS.waterMost` | ml of water a day more for each training day a week, and the limits of what is proposed | |
| `TISSUE.fatKcal`, `TISSUE.leanKcal` | kcal in a kg of body fat and of lean tissue | hall2008 |
| `TISSUE.forbes` | kg, how a change of weight splits between lean and fat | Forbes, in hall2008 |
| `TISSUE.buildKcal`, `TISSUE.burnPerKg` | kcal to build a kg of tissue on top of what it holds, and kcal a day burn changes for each kg of body weight | hall2011, polidori2016 |
| `TISSUE.intakeFollow`, `TISSUE.followDays` | share of a change in food that burn follows, and in how many days, which is ours | polidori2016, hall2011 |
| `TISSUE.fatOfChange`, `TISSUE.leastFatKg` | share of a change of tissue that is counted as fat, and kg of body fat taken at least for what a kg of change holds | |
| `TISSUE.ordinaryBmi`, `TISSUE.overBmiCounts`, `ORDINARY_FAT` | kg/m² up to which the whole weight counts for protein, fat and water, the share of what is above, and the share of body fat that counts when it was measured | a common habit for people with much body fat |
| `WATER.fastWater`, `WATER.slowWater` | kg of water that comes and goes within days, and over weeks, deviations | the first near what men weighed daily showed (cheuvront2004) |
| `WATER.fastKeep`, `WATER.slowKeep` | share of each still there a day later | |
| `WATER.startWater`, `WATER.startWaterDays`, `WATER.startWaterMost` | g of water that leaves for each kcal eaten less, or comes for each one more, in how many days, and kg at most | early loss points to 1.6 (heymsfield2012), and half of it is used, see the rule on simulating |
| `WATER.trendFollow`, `WATER.trendSpeed`, `WATER.trendSpeedDrift` | kg the weight line may move in a day by itself, where more follows the scale faster; kg a day it may rise or fall from the start, and how far that moves from day to day, deviations | |
| `WATER.hiddenLeast`, `WATER.hiddenSure` | kg of slow water, and how many deviations of it, from which the app says that water hides the loss: one in twenty by chance | |
| `WATER.scaleError`, `WATER.taggedError` | kg a scale is off, and the doubt added on a day marked with something that moves it | |
| `WATER.waistPerKg`, `WATER.waistError` | cm of waist for each kg of body fat, and cm a tape is off, a deviation | from chi2022 and wong2025; published errors run from 0.7 to 15 (verweij2013) |

## Rules

### 1. No number is hidden in a formula

**Do:** Make a number a person would really choose a setting, with its unit, its range and its page of the wiki, and put any other into `src/shared/config/energy/` with a row in the table above: its unit and its source, or none when it is our own estimate.
**Why:** A number in the middle of a formula says neither what it means nor where it comes from, and a setting nobody changes only makes the screens longer.

### 2. A change to the model is simulated before it ships

**Do:** Run the simulation before and after, read each situation and not only the mean, and drop the change if an ordinary situation gets worse.
**Why:** Expecting 1.6 g of water for each kcal had the best mean, and misled people whose water did not leave; half of it costs them almost nothing.

### 3. Raise the version when the estimate changes meaning

**Do:** Raise `modelVersion` in `src/backend/services/energy/` in the same edit as any change to what burn, maintenance or tissue mean.
**Why:** It is stored with each check-in, and without it an old check-in cannot be told from one made by other rules.

### 4. Today's numbers never see the future

**Do:** Use the look back only for past points of the chart, and take every number the check-in uses from the forward walk.
**Why:** The look back rewrites the past, so a decision based on it could not be explained by what was known that day.

### 5. A person's weight comes from the scale

**Do:** Show and judge weight, its pace and the goal by `trendKg` and `trendKgPerWeek`, which no food, burn or first guess goes into; keep `tissueKg` inside the sums, and speak of hidden water only when `hiddenSure`, with "about".
**Why:** Someone who logs 40 % too little once read "down 3.2 kg" while the scale had lost 1.6: food against the formula said fat, and water was made up to explain the scale.

### 6. One plan on every screen

**Do:** Take the calories, the kg a week, the date and the line ahead from the one plan, leave what a person set as it is, and let a check-in propose what changed.
**Why:** The app proposes and never decides, and two screens that work out a goal each for themselves disagree.

### 7. Doubt is not dropped in silence

**Do:** Keep a day that looks half logged, with more doubt, and return its date so the screen can ask.
**Why:** The same small day is a forgotten dinner for one person and a real fast day for another, and only they know.

### 8. Losing never means a surplus

**Do:** Hold at maintenance when the least food would put the target above it.
**Why:** A limit that is higher than the burn would make somebody gain on a diet the app made.

### 9. Notes inform, limits warn

**Do:** Make a worry a note in the advice, and a limit a `warning` of the plan with its figure, never a block and never a question. Two things hold: `LIMITS.leastKcal`, and people who must not diet (under 18, pregnant, breastfeeding, underweight). A goal without a pace of its own is held by all limits until its pace is chosen.
**Why:** An adult who is refused leaves for an app that says nothing, and one who is told can decide.

### 10. A corrected fact is no check-in

**Do:** Let a target that came from the plan follow in full, at once, when a fact it rests on is corrected; let one that was typed stay, and offer the new number.
**Why:** A man who corrected his heavy work to a desk kept a target of 3,120 kcal over a burn of 2,970.
