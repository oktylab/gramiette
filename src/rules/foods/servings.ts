import type { Serving } from '@/domain/food'

type OwnServing = Serving & { foodId: string }

// The food's own servings plus this person's.
export function withMyServings<T extends { servings: Serving[] }>(food: T, mine: readonly OwnServing[]): T {
  if (!mine.length) return food
  const own = mine.map(({ foodId: _foodId, ...serving }) => serving)
  return { ...food, servings: [...food.servings.filter(({ id }) => !id.startsWith('u-')), ...own] }
}
