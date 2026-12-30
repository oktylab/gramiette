export const GOAL_KINDS = ['lose', 'maintain', 'gain', 'recomp'] as const

export type GoalKind = (typeof GOAL_KINDS)[number]

export const PACE_NAMES = ['easy', 'normal', 'fast'] as const

export const PACE_CHOICES = [...PACE_NAMES, 'custom'] as const

export type Pace = (typeof PACE_NAMES)[number]

export type PaceChoice = (typeof PACE_CHOICES)[number]

export interface OwnPace {
  kgPerWeek: number | null
  reachOn: string | null
  kcalPerDay: number | null
}

export const NO_OWN_PACE: OwnPace = { kgPerWeek: null, reachOn: null, kcalPerDay: null }
