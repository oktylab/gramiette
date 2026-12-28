import type { FoodSource } from './food'

export interface FoodFilter {
  /** the tables that are switched on; the person's own foods are always among them */
  tables: readonly FoodSource[]
  /** only these of them */
  only?: readonly FoodSource[]
  category?: string
  hasBarcode?: boolean
  /** only labels that state most of what a label can */
  complete?: boolean
  /** only the person's own */
  mine?: boolean
  /** the person's deleted foods instead */
  archived?: boolean
}

export interface SearchWords {
  /** as it is searched for */
  key: string
  /** the words that must match */
  tokens: string[]
  /** the same words in English; one the French list does not know stays as it is */
  english: string[]
}

// Only what the order of a search needs.
export interface FoundFood {
  id: string
  source: string
  name: string
  /** its name in the person's language */
  own: string | null
  /** the language of `name` */
  language: string | null
  mine: boolean
  searchText: string
  completeness: number
  energy: number | null
  protein: number | null
  implausible: boolean
  /** every word that was typed is in it; the others only sound alike */
  match: boolean
  /** how alike, 0 to 1 */
  alike: number
  /** how often the person ate it lately */
  eaten: number
}

export interface PageOfFoods {
  offset: number
  limit: number
  /** the most protein for its energy first */
  byProtein: boolean
}

export interface WordsToFind {
  key: string
  english: string
  /** for each word the ways it may stand in a food */
  ways: string[][]
  /** the person's language */
  locale: string
}
