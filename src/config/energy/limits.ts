// Where a plan stops, slows down or says a word. One line each: unit, then source; "ours" is our own estimate, no study
// gives it.
export const LIMITS = {
  /** kcal a day, the least any plan gives; below it a diet belongs in medical care (jensen2014) */
  leastKcal: 800,
  /** kcal a day, under which a man gets a word: the bottom of what doctors usually prescribe (jensen2014) */
  floorMale: 1500,
  /** the same for a woman; jensen2014 */
  floorFemale: 1200,
  /** share of the maintenance from which a deficit gets a word (jensen2014) */
  maxDeficit: 0.3,
  /** % of body weight a week from which losing costs more muscle (issn2026) */
  fastLoss: 1,
  /** % of body weight a week from which gaining is mostly fat (helms2023) */
  fastGain: 0.5,
  /** kcal a day a kg of body fat can give; a larger deficit gets a word; one calculation on old data (alpert2005) */
  fatSupply: 69,
  /** weeks before the goal in which the pace eases off; ours */
  taperWeeks: 4,
  /** share of the pace that is left at the goal; ours */
  taperLeast: 0.25,
  /** kcal a day of deficit from which someone who trains gets a word, never a block; muscle gain stops there (murphy2022) */
  deficitNote: 500,
  /** kcal a day per kg of lean mass left after training, under which a lean man gets a word; ours, lower than for women */
  lowEnergyMale: 25,
  /** the same for a woman; loucks2003 */
  lowEnergyFemale: 30,
}
