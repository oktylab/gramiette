import type { RecipeUse } from '@/domain/recipes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whether the recipe is one of `from` or anywhere below them.
export function reaches(uses: RecipeUse[], from: string[], id: string): boolean {
  const below = Map.groupBy(uses, ({ outer }) => outer)
  // a set that grows while it is walked: every recipe once, also when the uses go round
  const found = new Set(from)
  for (const recipe of found) for (const { inner } of below.get(recipe) ?? []) found.add(inner)
  return found.has(id)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whether any recipe contains itself.
export function hasLoop(uses: RecipeUse[]): boolean {
  return uses.some(({ outer, inner }) => reaches(uses, [inner], outer))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The recipe and all above it, each after those it uses: the order to work them out in.
export function upwards(uses: RecipeUse[], id: string): string[] {
  const above = Map.groupBy(uses, ({ inner }) => inner)
  const seen = new Set<string>()
  const order: string[] = []
  const visit = (recipe: string): void => {
    if (seen.has(recipe)) return
    seen.add(recipe)
    for (const { outer } of above.get(recipe) ?? []) visit(outer)
    order.unshift(recipe)
  }
  visit(id)
  return order
}
