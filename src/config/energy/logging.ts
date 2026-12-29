// How far a day's food is believed, one sd, and when a day is asked about. One line each: unit, then source; "ours" is our own estimate, no study gives it.
export const LOGGING = {
  /** share of the usual day (median of 14) under which an unmarked day is asked about; ours */
  lowDayShare: 0.7,
  /** kcal, a day logged in full; ours */
  logError: 130,
  /** kcal, a day marked as a fast; ours */
  fastError: 40,
  /** kcal, a day not (fully) logged; ours */
  gapError: 480,
}
