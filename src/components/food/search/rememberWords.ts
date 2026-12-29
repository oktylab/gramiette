import { foods } from '@/contracts/foods'
import { recentSearches } from '@/contracts/recentSearches'
import { ask, invalidate } from '@/page/api/ask'
import { FEWEST_LETTERS } from './useSearchWords.const'

export function rememberWords(words: string): void {
  if (words.length < FEWEST_LETTERS) return
  ask(foods.list, { query: { q: words, pageSize: 1, remember: '1' } }).then(
    () => invalidate(recentSearches),
    // Nobody waits for it, and the search itself went well.
    () => undefined,
  )
}
