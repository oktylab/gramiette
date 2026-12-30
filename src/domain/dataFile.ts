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

export interface DataFile {
  content: string
  type: string
  name: string
}
