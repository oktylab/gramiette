import { MutationObserver, type MutationOptions } from '@tanstack/react-query'
import { describe, expect, vi } from 'vitest'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { bodyMutations } from '@/frontend/queries/bodyMutations'
import { bodyQueries } from '@/frontend/queries/bodyQueries'
import { diaryMutations } from '@/frontend/queries/diaryMutations'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyMutations } from '@/frontend/queries/energyMutations'
import { energyQueries } from '@/frontend/queries/energyQueries'
import { foodMutations } from '@/frontend/queries/foodMutations'
import { foodQueries } from '@/frontend/queries/foodQueries'
import { nutrientQueries } from '@/frontend/queries/nutrientQueries'
import { profileMutations } from '@/frontend/queries/profileMutations'
import { profileQueries } from '@/frontend/queries/profileQueries'
import { queryClient } from '@/frontend/queries/queryClient'
import { record } from '../../plugins/builders/foods'
import { fillDiary, type Made } from '../../plugins/builders/fullDiary'
import { it as withApp } from '../../plugins/it'
import { pageOnEngine } from '../../plugins/pageOnEngine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = withApp
  .extend('date', '2026-12-07')
  .extend('span', { from: '2026-12-01', to: '2026-12-28' })
  .extend('made', async ({ app }): Promise<Made> => {
    await app.stored(record({ sourceId: '1', name: 'Oats', nutrients: { energy: 379, protein: 13, iron: 4 } }))
    pageOnEngine()
    return fillDiary(app)
  })
  .extend('look', ({ made, date, span }) => async (): Promise<void> => {
    const [way] = (await queryClient.query(activityQueries.list(span))).items
    await Promise.all([
      queryClient.query(diaryQueries.day(date)),
      ...(way ? [queryClient.query(activityQueries.get(way.id))] : []),
      queryClient.query(activityQueries.going()),
      queryClient.query(bodyQueries.readings(span)),
      queryClient.query(diaryQueries.average(date, 'breakfast')),
      queryClient.query(diaryQueries.days(span)),
      queryClient.query(diaryQueries.history(span)),
      queryClient.query(diaryQueries.start()),
      queryClient.query(diaryQueries.rings(span)),
      queryClient.query(diaryQueries.recentFoods()),
      queryClient.query(diaryQueries.amounts(made.bread)),
      queryClient.query(energyQueries.state(date)),
      queryClient.query(energyQueries.goals()),
      queryClient.query(energyQueries.targets(date)),
      queryClient.query(energyQueries.checkIns()),
      queryClient.query(foodQueries.get(made.bread)),
      queryClient.query(foodQueries.get(made.recipe)),
      queryClient.query(foodQueries.own()),
      queryClient.query(foodQueries.categories()),
      queryClient.query(foodQueries.favourites()),
      queryClient.query(foodQueries.servings()),
      queryClient.query(foodQueries.recentSearches()),
      queryClient.query(nutrientQueries.needs(date)),
      queryClient.query(nutrientQueries.report({ ...span, date: span.to })),
      queryClient.query(nutrientQueries.history('iron', { ...span, date: span.to })),
      queryClient.query(nutrientQueries.sources('iron', { per: '100g', date: span.to })),
      queryClient.query(profileQueries.get()),
    ])
  })
  .extend(
    'change',
    () =>
      async <Answer, Sent, Shown>(options: MutationOptions<Answer, Error, Sent, Shown>, sent: Sent): Promise<void> => {
        await new MutationObserver(queryClient, options).mutate(sent)
        await vi.waitUntil(() => !queryClient.isFetching() && !queryClient.isMutating())
      },
  )
  .extend(
    'said',
    () =>
      (data: unknown): string =>
        JSON.stringify(data, (key, value: unknown) => (key === 'updatedAt' ? undefined : value)),
  )
  .extend('wronglyKept', ({ said }) => async (): Promise<string[]> => {
    const kept = queryClient
      .getQueryCache()
      .findAll({ predicate: ({ state }) => !state.isInvalidated && state.data !== undefined })
    const before = kept.map(({ state }) => state.data)
    await Promise.all(kept.map((query) => query.fetch()))
    return kept.flatMap(({ queryKey, state }, at) =>
      queryClient.getQueryCache().find({ queryKey }) && said(state.data) !== said(before[at])
        ? [JSON.stringify(queryKey)]
        : [],
    )
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a page has asked before', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is asked again after every change that alters it', async ({ made, date, span, look, change, wronglyKept }) => {
    const changes: [string, () => Promise<void>][] = [
      ['a weight', () => change(bodyMutations.add(), [{ date: '2026-12-08', kind: 'weight', value: 61 }])],
      [
        'a meal',
        () => change(diaryMutations.add(), { date, mealSlot: 'lunch', foodId: made.bread, amount: 120, unit: 'g' }),
      ],
      ['a word about the day', () => change(diaryMutations.changeDay(date), { status: 'partial', tags: ['travel'] })],
      ['targets', () => change(energyMutations.saveTargets(), { date, targets: { energy: 1800, protein: 100 } })],
      ['a height', () => change(profileMutations.change(), { heightCm: 175 })],
      ['a star', () => change(foodMutations.star(), { id: made.bread, isStarred: true })],
      ['a search', () => change(foodMutations.remember(), 'rice')],
      [
        'a serving',
        () => change(foodMutations.addServing(), { foodId: made.bread, label: 'slice', quantity: 40, unit: 'g' }),
      ],
      [
        'a recipe',
        () =>
          change(foodMutations.saveRecipe(made.recipe), {
            name: 'Muesli',
            servings: 3,
            ingredients: [{ foodId: made.bread, amount: 90, unit: 'g' }],
          }),
      ],
      [
        'a goal',
        () =>
          change(energyMutations.savePlan(), {
            date,
            goal: { kind: 'maintain', pctPerWeek: 0, targetKg: null, taper: false },
            own: {},
            numbers: null,
          }),
      ],
      [
        'a way',
        async () => {
          const [way] = (await queryClient.query(activityQueries.list(span))).items
          await change(activityMutations.discard(), way?.id ?? '')
        },
      ],
      ['a food', () => change(foodMutations.remove(), made.bread)],
    ]
    for (const [name, make] of changes) {
      await look()
      await make().catch((error: unknown) => {
        throw new Error(name, { cause: error })
      })
      expect.soft(await wronglyKept(), name).toEqual([])
    }
  })
})
