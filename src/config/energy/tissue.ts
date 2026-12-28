// What body tissue holds, and how burn follows food and weight. One line each: unit, then source.
export const TISSUE = {
  /** kcal in a kg of body fat; hall2008 */
  fatKcal: 9441,
  /** kcal in a kg of lean tissue; hall2008 */
  leanKcal: 1816,
  /** kg, how a weight change splits between lean and fat (Forbes); hall2008 */
  forbes: 10.4,
  /** kcal to build a kg of tissue, on top of what it holds; hall2011 */
  buildKcal: 200,
  /** kcal a day burn changes per kg of body weight; hall2011, polidori2016 */
  burnPerKg: 18,
  /** share of a change in food that burn follows within days; hall2011, polidori2016 */
  intakeFollow: 0.24,
  /** days it takes to follow; ours */
  followDays: 7,
}
