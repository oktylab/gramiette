import type { WikiRef } from '@/contracts/wiki'
import { plainText } from '@/domain/plainText'
import { wordsOf } from './wordsOf'

// Those that have every word somewhere, newest first, by their keys.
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
