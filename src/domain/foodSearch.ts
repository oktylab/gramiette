import type { FoodSource } from './food'

export interface FoodFilter {
  tables: readonly FoodSource[]
  only?: readonly FoodSource[]
  category?: string
  hasBarcode?: boolean
  complete?: boolean
  mine?: boolean
  archived?: boolean
}

export interface SearchWords {
  key: string
  tokens: string[]
  english: string[]
}

export interface FoundFood {
  id: string
  source: string
  name: string
  own: string | null
  language: string | null
  mine: boolean
  searchText: string
  completeness: number
  energy: number | null
  protein: number | null
  implausible: boolean
  match: boolean
  alike: number
  eaten: number
}

export interface PageOfFoods {
  offset: number
  limit: number
  byProtein: boolean
}

export interface WordsToFind {
  key: string
  english: string
  ways: string[][]
  locale: string
}
