export interface MacroTargets {
  energy?: number
  protein?: number
  carbohydrate?: number
  fat?: number
  fibre?: number
  sugars?: number
  saturatedFat?: number
  sodium?: number
  /** daily drinking goal in ml */
  water?: number
}

// What a person may set for themselves and have worked out again.
export const OWN_TARGETS = ['protein', 'carbohydrate', 'fat', 'water'] as const
export type OwnTargets = Pick<MacroTargets, (typeof OWN_TARGETS)[number]>

export const TARGET_SOURCES = [
  'manual',
  'setup',
  // worked out for the goal, or taken from there; in an older database the goal page wrote 'manual'
  'plan',
  'checkin',
  // a stretch at maintenance, up to 2.0.1: days behind somebody still have it
  'break',
] as const
export type TargetSource = (typeof TARGET_SOURCES)[number]
