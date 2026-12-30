import { diary } from '@/contracts/diary'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import type { Sent } from '@/core/endpoint'
import { record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'

type Input = Sent<typeof diaryEntries.add>['body']

export const it = base
  .extend('date', '2026-10-01')
  .extend(
    'buckwheat',
    record({
      name: 'Buckwheat',
      nutrients: { energy: 350, protein: 12, fat: 3 },
      servings: [{ id: 'mug', label: 'mug', quantity: 160, unit: 'g' }],
      defaultServingId: 'mug',
    }),
  )
  .extend('foodId', ({ app, buckwheat }) => app.stored(buckwheat))
  .extend('log', ({ app, date, foodId }) => async (entry: Partial<Input>): Promise<Entry> => {
    const body = { date, mealSlot: 'breakfast', foodId, amount: 1, unit: 'serving', ...entry }
    return (await app.ask(diaryEntries.add, { body })).entry
  })
  .extend('namesOn', ({ app }) => async (date: string): Promise<string[][]> => {
    const { meals } = await app.ask(diary.day, { params: { date } })
    const eaten = meals.filter(({ entries }) => entries.length > 0)
    return eaten.map(({ id, entries }) => [id, ...entries.map(({ name }) => name)])
  })
