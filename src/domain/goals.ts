export const GOAL_KINDS = ['lose', 'maintain', 'gain', 'recomp'] as const

export type GoalKind = (typeof GOAL_KINDS)[number]

// Three paces that fill in a number, and the one that a person sets.
export const PACE_NAMES = ['easy', 'normal', 'fast'] as const
export const PACE_CHOICES = [...PACE_NAMES, 'custom'] as const

export type Pace = (typeof PACE_NAMES)[number]
export type PaceChoice = (typeof PACE_CHOICES)[number]

// The way to a goal, one of the three: kg a week, below 0 when losing; a day to be there, with the kg a week that it asked
// for when it was set; or kcal a day.
export interface OwnPace {
  kgPerWeek: number | null
  reachOn: string | null
  kcalPerDay: number | null
}

export const NO_OWN_PACE: OwnPace = { kgPerWeek: null, reachOn: null, kcalPerDay: null }
