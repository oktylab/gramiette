export const DAY_STATUSES = ['complete', 'partial', 'fast'] as const

export type DayStatus = (typeof DAY_STATUSES)[number]

// Things that move the scale without moving fat: the energy model trusts the weight of such a day less.
export const DAY_TAGS = [
  'salty',
  'alcohol',
  'travel',
  'sick',
  'period',
  'hardTraining',
  'poorSleep',
  'constipated',
  'lifeChange',
] as const

export type DayTag = (typeof DAY_TAGS)[number]

export interface DayInfo {
  /** null: nobody said, so the app judges by what is in the day */
  status: DayStatus | null
  tags: DayTag[]
  note: string | null
}
