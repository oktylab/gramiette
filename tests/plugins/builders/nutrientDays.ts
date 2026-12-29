// Meals of which only the nutrients matter, added the way the screens add them.
import { diaryEntries } from '@/contracts/diaryEntries'
import { addDays } from '@/domain/days'
import type { TestApp } from '../app'

export const END = '2026-10-31'

export const MAN_PROFILE = { sex: 'male', birthYear: 1996, heightCm: null } as const

type Nutrients = Record<string, number>

interface Meals {
  days: number
  name?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function ateOn(app: TestApp, date: string, nutrients: Nutrients, name = 'Lentil bowl'): Promise<void> {
  const custom = { name, nutrients }
  await app.ask(diaryEntries.add, {
    body: { date, mealSlot: 'lunch', custom, amount: 1, unit: 'serving', sourceKind: 'custom' },
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same meal every day, up to END.
export async function ateFor(app: TestApp, nutrients: Nutrients, { days, name }: Meals): Promise<void> {
  for (let back = 0; back < days; back++) await ateOn(app, addDays(END, -back), nutrients, name)
}
