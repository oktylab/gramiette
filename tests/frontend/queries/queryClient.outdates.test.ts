import { matchQuery } from '@tanstack/react-query'
import { describe, expect, it as base } from 'vitest'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { bodyQueries } from '@/frontend/queries/bodyQueries'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'
import { foodQueries } from '@/frontend/queries/foodQueries'
import { nutrientQueries } from '@/frontend/queries/nutrientQueries'
import { profileQueries } from '@/frontend/queries/profileQueries'
import { queryClient } from '@/frontend/queries/queryClient'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('old', () => (change: keyof typeof QUERY_OUTDATES): string[] => {
  const cache = queryClient.getQueryCache()
  const span = { from: '2026-03-01', to: '2026-03-07' }
  const keys = [
    activityQueries.list(span),
    activityQueries.get('7'),
    bodyQueries.readings(span),
    diaryQueries.day('2026-03-01'),
    diaryQueries.average('2026-03-01', 'lunch'),
    diaryQueries.days(span),
    diaryQueries.history(span),
    diaryQueries.rings(span),
    diaryQueries.recentFoods(),
    energyQueries.state('2026-03-01'),
    energyQueries.goals(),
    energyQueries.targets('2026-03-01'),
    energyQueries.checkIns(),
    foodQueries.get('7'),
    foodQueries.own(),
    foodQueries.list({}),
    foodQueries.favourites(),
    foodQueries.servings(),
    foodQueries.recentSearches(),
    nutrientQueries.needs('2026-03-01'),
    profileQueries.get(),
  ].map(({ queryKey }) => queryKey)
  for (const queryKey of keys) cache.build(queryClient, { queryKey })
  const found = cache
    .getAll()
    .filter((query) => QUERY_OUTDATES[change].some((queryKey) => matchQuery({ queryKey }, query)))
  return found.map(({ queryKey }) => queryKey.slice(0, 2).join('.')).sort()
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('QUERY_OUTDATES, what a change makes old', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[keyof typeof QUERY_OUTDATES, string]>([
    ['activities', 'activities.get activities.list energy.get history.get nutrients.needs rings.list'],
    ['readings', 'energy.get goals.list history.get nutrients.needs rings.list readings.list'],
    [
      'diaryEntries',
      'diary.average diary.get energy.get foods.get foods.own history.get nutrients.needs rings.list loggedFoods.recent recentSearches.list',
    ],
    ['days', 'days.list diary.average diary.get energy.get history.get nutrients.needs rings.list'],
    [
      'checkIns',
      'checkIns.list diary.average diary.get energy.get goals.list history.get nutrients.needs rings.list targets.get',
    ],
    [
      'goals',
      'checkIns.list diary.average diary.get energy.get goals.list history.get nutrients.needs rings.list targets.get',
    ],
    ['targets', 'diary.average diary.get energy.get history.get nutrients.needs rings.list targets.get'],
    ['profile', 'diary.average diary.get energy.get history.get nutrients.needs rings.list servings.list targets.get'],
    ['foods', 'favourites.list foods.get foods.list foods.own loggedFoods.recent recentSearches.list'],
    ['favourites', 'favourites.list'],
    ['servings', 'servings.list'],
    [
      'recipes',
      'diary.average diary.get favourites.list foods.get foods.list foods.own loggedFoods.recent recentSearches.list',
    ],
    ['recentSearches', 'recentSearches.list'],
  ])('%s', ([change, expected], { old }) => {
    expect(old(change)).toEqual(expected.split(' ').sort())
  })
})
