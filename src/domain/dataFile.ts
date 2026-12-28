// The kinds of rows that belong to a person, each after those it points to. The names stand in the files people keep.
export const PERSONAL_KINDS = [
  'goals',
  'nutritionTargets',
  'checkIns',
  'days',
  'bodyWeights',
  'bodyMeasurements',
  'recipes',
  'savedMeals',
  'diaryEntries',
  'favouriteFoods',
  'userServings',
  'recentSearches',
  'userSupplements',
  'supplementIntakes',
  'photos',
] as const
export type PersonalKind = (typeof PERSONAL_KINDS)[number]

export type FileKind = PersonalKind | 'foods' | 'supplements' | 'supplementIngredients' | 'recipeIngredients'

export type Row = Record<string, unknown>
