import type { WikiPage } from '@/contracts/wiki'
import { plainText } from '@/domain/plainText'
import { wordsOf } from './wordsOf'

// How much a word counts by where it stands.
const TITLE = 9
const SUMMARY = 3
const TEXT = 1

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The pages that have every word somewhere, the best one first. Null while nothing is typed.
export function findPages(pages: WikiPage[], search: string): WikiPage[] | null {
  const words = wordsOf(search)
  if (!words.length) return null
  return pages
    .map((page) => ({ page, score: scoreOf(page, words) }))
    .filter(({ score }) => score > 0)
    .sort((one, other) => other.score - one.score)
    .map(({ page }) => page)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// 0 when a word is missing.
function scoreOf({ title, summary, body }: WikiPage, words: string[]): number {
  const places = [
    { text: plainText(title), counts: TITLE },
    { text: plainText(summary), counts: SUMMARY },
    { text: plainText(body), counts: TEXT },
  ]
  const scores = words.map((word) => places.find(({ text }) => text.includes(word))?.counts ?? 0)
  return scores.includes(0) ? 0 : scores.reduce((sum, score) => sum + score, 0)
}
