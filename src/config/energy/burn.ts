// The first estimate of what someone burns, and how it is learned from then on. One line each: unit, then source;
// "ours" is our own estimate, no study gives it. Evidence: docs/guides/energy.md and the wiki.
export const BURN = {
  /**
   * × resting energy, mostly in bed; ours, between two measured ones: 1.17 to 1.27 in people bound to a chair (sacn2011)
   * and 1.40, the low end of sedentary lives (fao2001)
   */
  palLying: 1.3,
  /** × resting energy, sitting all day; set so that Mifflin × this meets the 2023 Dietary Reference Intakes (drienergy2023) */
  palSitting: 1.5,
  /** × resting energy, sitting and moving mixed; set as palSitting */
  palMixed: 1.6,
  /** × resting energy, on one's feet all day; set as palSitting */
  palActive: 1.75,
  /** × resting energy, hard work all day; set as palSitting */
  palHeavy: 1.9,
  /** added to the level above per training day a week; set as palSitting */
  palTraining: 0.02,
  /** days a body fat or tape value describes the person; ours */
  measuredFor: 180,
  /** days the "current pace" looks back over; ours */
  window: 21,
  /** kcal a day real burn wanders from one day to the next, one sd; ours */
  burnDrift: 10,
  /** kcal a day burn may have moved on a day marked "my life changed", one sd; ours */
  lifeChange: 250,
  /** past days of the chart are seen again with what came after, today's number never is; ours */
  smoothPast: true,
  /** share of the first guess it may be wrong by, one sd; ours, from how far formulas miss (oneill2023) */
  guessError: 0.13,
  /**
   * share of the burn the log misses as a habit, one sd; ours, logs miss 10 to 25 % (zhang2021, bajunaid2025). On top
   * of guessError, because what is learned is the burn as logged
   */
  logHabit: 0.13,
}

// × resting energy, set by hand: from just under the least that was measured in people bound to a chair, 1.17, to the most
// that can be kept up, about 2.5 (sacn2011).
export const OWN_FACTOR = { min: 1.1, max: 2.5, step: 0.05 }
