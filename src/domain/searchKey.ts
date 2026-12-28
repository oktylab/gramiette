import { plainText } from './plainText'

// Letters that are two when they are written plainly.
const LIGATURES = { œ: 'oe', æ: 'ae', ß: 'ss' } as const

// The form names are stored in and searched for: changing it means writing search_text of every food again.
export function searchKey(...parts: (string | null | undefined)[]): string {
  let text = plainText(parts.filter(Boolean).join(' '))
  for (const [letter, plain] of Object.entries(LIGATURES)) text = text.replaceAll(letter, plain)
  // the rest only stands between words, but for "3.5%", "0,1" and "b12+"
  return text.replace(/[^a-z0-9%.,+]+/g, ' ').trim()
}
