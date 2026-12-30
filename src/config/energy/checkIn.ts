// When a check-in has enough to go on, and how big a change must be. How often it comes is a setting.
// One line each: unit, then source; "ours" is our own estimate, no study gives it.
export const CHECK_IN = {
  /** days after a new goal in which water hides what tissue does; more than 28 for a fair estimate (hallchow2011) */
  settleDays: 28,
  /** logged days it needs; ours */
  needDays: 7,
  /** weigh-ins it needs; ours */
  needWeighIns: 4,
  /** kcal a day, a smaller change is not proposed; ours */
  smallestStep: 60,
  /** kg a week either way that still count as planned, a scale says it no finer; ours */
  asPlanned: 0.1,
  /** kcal a day of error that is taken to matter, more = changes come faster; ours */
  boldness: 300,
}

// The newest ones, more than a year of weeks.
export const CHECK_INS_SHOWN = 60
