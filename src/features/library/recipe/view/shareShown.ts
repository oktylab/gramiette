import type { Recipe } from '@/contracts/recipes'

const HUNDRED_G = 100

export type Shown = 'portion' | 'whole' | '100'

// How much of the whole dish the numbers are for.
export function shareShown(shown: Shown, { servings, nutrition }: Pick<Recipe, 'servings' | 'nutrition'>): number {
  const { weightG } = nutrition
  if (shown === 'portion') return 1 / servings
  if (shown === 'whole') return 1
  return weightG ? HUNDRED_G / weightG : 0
}
