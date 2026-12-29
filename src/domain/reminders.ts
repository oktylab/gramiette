export const REMINDER_KINDS = ['water', 'meal', 'weigh'] as const

export type Reminder = { at: Date; date: string } & (
  { kind: 'water'; drankMl: number; goalMl: number } | { kind: 'meal'; meal: string } | { kind: 'weigh' }
)
