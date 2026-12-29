// The kinds of rows that belong to a person, each after those it points to. The names stand in the files people keep.
export const PERSONAL_KINDS = [
  'goals',
  'nutritionTargets',
  'checkIns',
  'days',
  'bodyReadings',
  'recipes',
  'diaryEntries',
  'favouriteFoods',
  'userServings',
  'userSupplements',
  'supplementIntakes',
  'photos',
] as const
export type PersonalKind = (typeof PERSONAL_KINDS)[number]

export type FileKind = PersonalKind | 'foods' | 'supplements'

export type Row = Record<string, unknown>
