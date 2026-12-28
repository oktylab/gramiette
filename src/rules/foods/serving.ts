// Origin: OpenNutriTracker, GPL-3.0. That the last figure is the one that counts (its meal_entity.dart).

const UNITS: Record<string, readonly ['g' | 'ml', number]> = {
  g: ['g', 1],
  gr: ['g', 1],
  gram: ['g', 1],
  grams: ['g', 1],
  gramme: ['g', 1],
  grammes: ['g', 1],
  ml: ['ml', 1],
  cl: ['ml', 10],
  dl: ['ml', 100],
  l: ['ml', 1000],
}

// a letter after the unit makes it another word ("2 gélules", "1 large"), and "1/2 l" is not 2 l
const FIGURE = /(?<![\d/.,])(\d+(?:[.,]\d+)?)\s*(grammes?|grams?|gr|g|ml|cl|dl|l)(?!\p{L})/giu

// The weight in a serving somebody wrote, "2 Tbsp (32 g)": half of the products of Open Food Facts have only that. Null
// when the text names no weight or volume.
export function amountIn(text: unknown): { quantity: number; unit: 'g' | 'ml' } | null {
  const [, figure = '', word = ''] = [...String(text ?? '').matchAll(FIGURE)].at(-1) ?? []
  const known = UNITS[word.toLowerCase()]
  if (!known) return null
  const [unit, times] = known
  const quantity = Number(figure.replace(',', '.')) * times
  return quantity > 0 ? { quantity, unit } : null
}
