// Water and the scale: how weight moves without tissue, and how far a reading is believed. One line each: unit, then
// source; "ours" is our own estimate, no study gives it.
export const WATER = {
  /** kg of water that comes and goes within days, one sd; ours, near what men weighed daily showed (cheuvront2004) */
  fastWater: 0.55,
  /** share of that water still there a day later; ours */
  fastKeep: 0.65,
  /** kg of water that builds up or leaves over weeks, one sd; ours */
  slowWater: 0.75,
  /** share of that water still there a day later; ours */
  slowKeep: 0.965,
  /**
   * g of water that leaves (or comes) per kcal eaten less (or more); ours. Early weight loss (heymsfield2012) points to
   * about 1.6; half of it is used, because expecting water that does not leave misleads as much as ignoring water that
   * does, as simulated people showed
   */
  startWater: 0.8,
  /** days that water takes to leave; ours */
  startWaterDays: 5,
  /** kg of it at most; ours */
  startWaterMost: 2,
  /** kg starting or stopping creatine may move within four weeks, one sd; deminice2016 */
  creatineWater: 1,
  /** kg the weight line may move in a day by itself, one sd, more = it follows the scale faster; ours */
  trendFollow: 0.1,
  /** kg a scale is off, one sd; ours */
  scaleError: 0.2,
  /** kg of extra doubt about a weigh-in on a tagged day, one sd; ours */
  taggedError: 0.9,
  /** cm of waist per kg of body fat; ours, from chi2022 and wong2025 */
  waistPerKg: 0.9,
  /** cm a tape is off, one sd; ours, published values run from 0.7 to 15 (verweij2013) */
  waistError: 1.5,
}
