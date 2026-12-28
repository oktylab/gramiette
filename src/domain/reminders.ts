export const REMINDER_KINDS = ['water', 'supplements', 'log', 'meal', 'weigh', 'protein', 'week'] as const

export interface WeekSummary {
  /** days with something logged */
  logged: number
  of: number
  /** on the logged days; null without one */
  avgKcal: number | null
  /** logged days that reached 90 % of their protein target */
  proteinHit: number
  /** logged days with a protein target, whose food states its protein */
  proteinDays: number
}

export type Reminder = { at: Date; date: string } & (
  | { kind: 'water'; drankMl: number; goalMl: number }
  | { kind: 'supplements'; names: string[] }
  | { kind: 'log' }
  | { kind: 'meal'; meal: string }
  | { kind: 'weigh' }
  | { kind: 'protein'; gap: number }
  | { kind: 'week'; summary: WeekSummary }
)
