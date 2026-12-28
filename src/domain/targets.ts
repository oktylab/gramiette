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

export const TARGET_SOURCES = [
  'manual',
  'setup',
  // worked out for the goal, or taken from there; in an older database the goal page wrote 'manual'
  'plan',
  'checkin',
  // a stretch at maintenance: the next row ends it
  'break',
] as const
export type TargetSource = (typeof TARGET_SOURCES)[number]
