import { type DefaultError, type MutationState, mutationOptions } from '@tanstack/react-query'
import type { Sent } from '@/shared/core/endpoint'
import type { BarcodeFormat } from '@/shared/enums/barcode'
import { favourites } from '@/shared/schemas/foods/favourites'
import { foods, type OwnFoodInput } from '@/shared/schemas/foods/foods'
import { foodUpdates } from '@/shared/schemas/foods/foodUpdates'
import { photos } from '@/shared/schemas/foods/photos'
import { recipes } from '@/shared/schemas/foods/recipes'
import { servings } from '@/shared/schemas/foods/servings'
import { sources } from '@/shared/schemas/foods/sources'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { ask } from '@/frontend/services/api/apiRequest'
import { foodByCode } from '@/frontend/services/foods/foodByCode'
import { type FoodPurpose, saveFood } from '@/frontend/services/foods/foodSaveFood'
import { foodQueries } from './foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ofNothing = { invalidates: QUERY_OUTDATES.nothing }
const ofFoods = { invalidates: QUERY_OUTDATES.foods }

const ofServings = { invalidates: QUERY_OUTDATES.servings }

const ofRecipes = { invalidates: QUERY_OUTDATES.recipes }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodStarring {
  id: string
  isStarred: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type FoodStarState = MutationState<unknown, DefaultError, FoodStarring>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodTelling {
  isQuiet?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodCode {
  code: string
  format?: BarcodeFormat | undefined
  signal?: AbortSignal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const foodMutations = {
  save: (purpose: FoodPurpose) =>
    mutationOptions({
      meta: { ...ofFoods, isQuiet: true },
      mutationFn: (body: OwnFoodInput) => saveFood(body, purpose),
    }),
  remove: () => mutationOptions({ meta: ofFoods, mutationFn: (id: string) => ask(foods.remove, { params: { id } }) }),
  restore: () => mutationOptions({ meta: ofFoods, mutationFn: (id: string) => ask(foods.restore, { params: { id } }) }),
  star: () =>
    mutationOptions({
      mutationKey: ['favourites', 'save'],
      scope: { id: 'favourites' },
      mutationFn: ({ id, isStarred }: FoodStarring) =>
        ask(isStarred ? favourites.save : favourites.remove, { params: { id } }),
      onSettled: (_answer, _error, _sent, _shown, { client }) =>
        client.invalidateQueries({ queryKey: foodQueries.favourites().queryKey }),
    }),
  remember: () =>
    mutationOptions({
      meta: { invalidates: QUERY_OUTDATES.recentSearches, isQuiet: true },
      mutationFn: (q: string) => ask(foods.list, { query: { q, pageSize: 1, remember: '1' } }),
    }),
  findByCode: ({ isQuiet = false }: FoodTelling = {}) =>
    mutationOptions({
      meta: { ...ofNothing, isQuiet },
      mutationFn: ({ code, format, signal }: FoodCode) => foodByCode(code, format, signal),
    }),
  checkUpdate: () =>
    mutationOptions({ meta: ofNothing, mutationFn: (id: string) => ask(foodUpdates.get, { params: { id } }) }),
  update: ({ isQuiet = false }: FoodTelling = {}) =>
    mutationOptions({
      meta: { ...ofFoods, isQuiet },
      mutationFn: (id: string) => ask(foodUpdates.apply, { params: { id } }),
    }),
  bringSources: () => mutationOptions({ meta: ofFoods, mutationFn: (_source: string) => ask(sources.bring, {}) }),
  addPhoto: () =>
    mutationOptions({
      meta: { ...ofNothing, isQuiet: true },
      mutationFn: async (make: () => string | Promise<string>) => ask(photos.add, { body: { data: await make() } }),
    }),
  addServing: () =>
    mutationOptions({
      meta: ofServings,
      mutationFn: (body: Sent<typeof servings.add>['body']) => ask(servings.add, { body }),
    }),
  removeServing: () =>
    mutationOptions({ meta: ofServings, mutationFn: (id: string) => ask(servings.remove, { params: { id } }) }),
  saveRecipe: (id: string | undefined, { isQuiet = false }: FoodTelling = {}) =>
    mutationOptions({
      meta: { ...ofRecipes, isQuiet },
      mutationFn: (body: Sent<typeof recipes.add>['body']) =>
        id ? ask(recipes.save, { params: { id }, body }) : ask(recipes.add, { body }),
    }),
  addEatenRecipe: () =>
    mutationOptions({
      meta: ofRecipes,
      mutationFn: (body: Sent<typeof recipes.addEaten>['body']) => ask(recipes.addEaten, { body }),
    }),
}
