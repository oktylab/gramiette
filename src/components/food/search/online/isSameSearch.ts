import type { Search } from './useOnlineFoods'

export const isSameSearch = (one: Search | null, other: Search | null): boolean =>
  one?.words === other?.words && one?.retries === other?.retries
