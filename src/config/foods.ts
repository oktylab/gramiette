export const OWN_SERVINGS_PER_FOOD = 10

export const RECENT_SEARCHES_KEPT = 15

// What a person ate in the last days comes first in a search.
export const FAMILIAR_DAYS = 120

// The share of the main values from which a label counts as complete.
export const WHOLE_LABEL = 0.75

export const CATALOGUE_UPDATE = {
  /** a question of a screen waits for the step it meets: 100 foods took 0.1 s on a PC, a phone is several times slower */
  foodsPerStep: 25,
  /** between two steps the questions of the screens get their turn */
  pauseMs: 5,
  /** then the database is made safe, so an app closed half way does not go through all of it at its next start */
  stepsUntilSafe: 100,
  foodsPerDelete: 500,
} as const

// OpenNutriTracker keeps them 90 days; here every pause while typing is a search, so they are more.
export const UNUSED_PRODUCT_DAYS = 30

// g per ml of what people eat; outside of it a table has a slip.
export const DENSITY = { least: 0.2, most: 2.5 } as const
