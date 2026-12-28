import type { FoundFood } from '@/domain/foodSearch'
import { searchKey } from '@/domain/searchKey'
import { foodMarks, type SearchOrder } from './foodMarks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Best first, each food once. Equally good ones keep one order, so page 2 goes on where page 1 stopped.
export function rankFoods(found: readonly FoundFood[], typed: string, order: SearchOrder = {}): FoundFood[] {
  const marks = foodMarks(typed, order)
  const ranked = found
    .map((food) => ({ food, marks: marks.map((mark) => mark(food)) }))
    .sort((a, b) => firstDifference(a.marks, b.marks) || (a.food.id < b.food.id ? -1 : 1))
  const byKey = new Map<string, FoundFood>()
  for (const { food } of ranked) {
    const key = copyKey(food)
    if (!byKey.has(key)) byKey.set(key, food)
  }
  return [...byKey.values()]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstDifference(a: readonly number[], b: readonly number[]): number {
  const at = a.findIndex((mark, i) => mark !== b[i])
  return (a[at] ?? 0) - (b[at] ?? 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same words in any order are the same food: "Yogurt, plain, whole milk" and "Yogurt, whole milk, plain". What a
// person made is never a copy, and the brand in its search text tells one product from others.
function copyKey({ id, mine, source, searchText, own, name }: FoundFood): string {
  if (mine) return id
  const text = source === 'off' || source === 'csv' ? searchText : searchKey(own ?? name)
  const words = [...new Set(text.split(/[ ,]+/))].filter((word) => word && word !== 'nfs')
  // a name in letters the search does not know has no words
  return words.length ? words.sort().join(' ') : id
}
