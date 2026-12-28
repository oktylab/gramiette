import { plainText } from '@/domain/plainText'
import type { T } from '@/i18n'
import { type FoundSetting, SETTINGS_INDEX } from './settingsIndex'

const MOST_HITS = 20

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// With every word of the query: first those whose own name has it, then by other words, then by page.
export function searchSettings(query: string, t: T): FoundSetting[] {
  const words = plainText(query).split(/\s+/).filter(Boolean)
  const byRank: FoundSetting[][] = [[], [], []]
  for (const setting of words.length ? SETTINGS_INDEX : []) byRank[rankOf(setting, words, t)]?.push(setting)
  return byRank.flat().slice(0, MOST_HITS)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How much of what is said of a setting it takes to have all the words; -1 when it never does.
function rankOf({ key, also = '', page }: FoundSetting, words: string[], t: T): number {
  const said = [t(key), also, page ? t(page) : ''].map(plainText)
  return said.findIndex((_, i) => {
    const soFar = said.slice(0, i + 1).join(' ')
    return words.every((word) => soFar.includes(word))
  })
}
