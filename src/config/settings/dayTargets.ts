export const DAY_KINDS = ['train', 'rest'] as const
export type DayKind = (typeof DAY_KINDS)[number]

// How the energy of a week is laid over its days. Weekdays count from 0, Sunday, to 6, Saturday.
export interface DaySchedule {
  enabled: boolean
  /** 'weekdays': some days are for training; 'custom': an amount of its own for each */
  source: 'weekdays' | 'custom'
  /** the training days of the week */
  weekdays: number[]
  /** what a training day has more, in kcal */
  extraKcal: number
  /** with 'custom': seven amounts in kcal, over the target or, below 0, under it */
  perDay?: number[]
}

// In kcal: what a training day has more, and how far a day of one's own may be from the target.
export const EXTRA_KCAL = { least: 50, most: 1000 }
export const MOST_KCAL_OFF = 1500

export const DEFAULT_SCHEDULE: DaySchedule = { enabled: false, source: 'weekdays', weekdays: [1, 3, 5], extraKcal: 200 }

// By date: what a day was when it was not what the schedule says.
export type DaySwaps = Partial<Record<string, DayKind>>

// A year of them, one a day.
export const SWAPS_KEPT = 366
