import type { QueryFilters } from '@tanstack/react-query'
import type { activities } from '@/shared/schemas/activity/activities'
import type { backup } from '@/shared/schemas/profile/backup'
import type { barcodes } from '@/shared/schemas/foods/barcodes'
import type { checkIns } from '@/shared/schemas/energy/checkIns'
import type { dataFiles } from '@/shared/schemas/profile/dataFiles'
import type { days } from '@/shared/schemas/diary/days'
import type { diary } from '@/shared/schemas/diary/diary'
import type { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import type { energy } from '@/shared/schemas/energy/energy'
import type { favourites } from '@/shared/schemas/foods/favourites'
import type { foods } from '@/shared/schemas/foods/foods'
import type { foodUpdates } from '@/shared/schemas/foods/foodUpdates'
import type { goals } from '@/shared/schemas/energy/goals'
import type { history } from '@/shared/schemas/diary/history'
import type { loggedFoods } from '@/shared/schemas/diary/loggedFoods'
import type { nutrients } from '@/shared/schemas/nutrients/nutrients'
import type { photos } from '@/shared/schemas/foods/photos'
import type { products } from '@/shared/schemas/foods/products'
import type { profile } from '@/shared/schemas/profile/profile'
import type { readings } from '@/shared/schemas/body/readings'
import type { recordings } from '@/shared/schemas/activity/recordings'
import type { recentSearches } from '@/shared/schemas/foods/recentSearches'
import type { recipes } from '@/shared/schemas/foods/recipes'
import type { reminders } from '@/shared/schemas/profile/reminders'
import type { rings } from '@/shared/schemas/diary/rings'
import type { servings } from '@/shared/schemas/foods/servings'
import type { sources } from '@/shared/schemas/foods/sources'
import type { targets } from '@/shared/schemas/energy/targets'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface QueryAsked {
  activities: keyof typeof activities
  backup: keyof typeof backup
  barcodes: keyof typeof barcodes
  checkIns: keyof typeof checkIns
  dataFiles: keyof typeof dataFiles
  days: keyof typeof days
  diary: keyof typeof diary
  diaryEntries: keyof typeof diaryEntries
  energy: keyof typeof energy
  favourites: keyof typeof favourites
  foods: keyof typeof foods
  foodUpdates: keyof typeof foodUpdates
  goals: keyof typeof goals
  history: keyof typeof history
  loggedFoods: keyof typeof loggedFoods
  nutrients: keyof typeof nutrients
  photos: keyof typeof photos
  products: keyof typeof products
  profile: keyof typeof profile
  readings: keyof typeof readings
  recentSearches: keyof typeof recentSearches
  recordings: keyof typeof recordings
  recipes: keyof typeof recipes
  reminders: keyof typeof reminders
  rings: keyof typeof rings
  servings: keyof typeof servings
  sources: keyof typeof sources
  targets: keyof typeof targets
  logs: 'pieces'
  map: 'along' | 'areaName' | 'areaSizes'
  wiki: 'all'
  pictures: 'film'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type QueryNamed = { [Contract in keyof QueryAsked]: readonly [Contract, QueryAsked[Contract]] }[keyof QueryAsked]

type QueryNaming = QueryNamed | readonly [...QueryNamed, unknown] | readonly [...QueryNamed, unknown, unknown]

export type QueryStart = NonNullable<QueryFilters['queryKey']>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: unknown
    queryKey: QueryNaming
    mutationKey: QueryNaming
    mutationMeta: {
      invalidates: readonly QueryStart[]
      isQuiet?: boolean
    }
  }
}
