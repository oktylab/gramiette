// The kinds of rows that belong to a person, each after those it points to. The names stand in the files people keep.
export const PERSONAL_KINDS = [
  'goals',
  'planDays',
  'days',
  'bodyReadings',
  'recipes',
  'diaryEntries',
  'keptFoods',
  'photos',
  'activities',
] as const
export type PersonalKind = (typeof PERSONAL_KINDS)[number]

export type FileKind = PersonalKind | 'foods'

export type Row = Record<string, unknown>
