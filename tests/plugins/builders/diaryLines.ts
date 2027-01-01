import { diary } from '@/shared/schemas/diary/diary'
import { diaryEntries, type Entry, type EntryInput } from '@/shared/schemas/diary/diaryEntries'
import type { TestApp } from '../app'
import { TODAY } from '../clock'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function linesOf(app: TestApp, date = TODAY): Promise<string[]> {
  const { meals, drinks } = await app.ask(diary.get, { params: { date } })
  return [...meals, { id: 'drinks', ...drinks }].flatMap(({ id, entries }) =>
    entries.map(({ name, amount, unit, nutrients }) => `${id}: ${name} ${amount} ${unit}, ${nutrients.energy ?? '?'}`),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function logged(
  app: TestApp,
  foodId: string,
  amount: number,
  over: Partial<EntryInput> = {},
): Promise<Entry> {
  const body = { date: TODAY, mealSlot: 'lunch', foodId, amount, unit: 'g', sourceKind: 'search' as const, ...over }
  return (await app.ask(diaryEntries.add, { body })).item
}
