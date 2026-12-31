import type { WikiPage, WikiRef } from '@/frontend/schemas/wiki'
import { plainText } from '@/shared/utils/text'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function scoreOf({ title, summary, body }: WikiPage, words: string[]): number {
  const places = [
    { text: plainText(title), counts: 9 },
    { text: plainText(summary), counts: 3 },
    { text: plainText(body), counts: 1 },
  ]
  const scores = words.map((word) => places.find(({ text }) => text.includes(word))?.counts ?? 0)
  return scores.includes(0) ? 0 : scores.reduce((sum, score) => sum + score, 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function findSources(refs: Record<string, WikiRef>, search: string): [key: string, source: WikiRef][] {
  const words = wordsOf(search)
  const textOf = ({ title, authors, journal, year, type, finding }: WikiRef): string =>
    plainText([title, authors, journal, year, type, finding].join(' '))
  return Object.entries(refs)
    .filter(([, source]) => {
      const text = textOf(source)
      return words.every((word) => text.includes(word))
    })
    .sort(([, one], [, other]) => other.year - one.year || one.authors.localeCompare(other.authors))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const wordsOf = (search: string): string[] => plainText(search).split(/\s+/).filter(Boolean)
