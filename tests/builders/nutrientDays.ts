// Meals and tablets of which only the nutrients matter, added the way the screens add them.
import { diaryEntries } from '@/contracts/diaryEntries'
import { intakes } from '@/contracts/intakes'
import { supplements } from '@/contracts/supplements'
import { addDays } from '@/domain/days'
import type { TestApp } from '../support/openApp'
import { nutrientLine, typedIn } from './supplements'

export const END = '2026-10-31'

export const MAN = { sex: 'male', birthYear: 1996, heightCm: null } as const

type Nutrients = Record<string, number>

interface Meals {
  days: number
  name?: string
}

interface Tablet {
  days: number
  unit?: string
  form: string | null
}

export async function ateOn(app: TestApp, date: string, nutrients: Nutrients, name = 'Lentil bowl'): Promise<void> {
  const custom = { name, nutrients }
  await app.ask(diaryEntries.add, {
    body: { date, mealSlot: 'lunch', custom, amount: 1, unit: 'serving', sourceKind: 'custom' },
  })
}

// The same meal every day, up to END.
export async function ateFor(app: TestApp, nutrients: Nutrients, { days, name }: Meals): Promise<void> {
  for (let back = 0; back < days; back++) await ateOn(app, addDays(END, -back), nutrients, name)
}

// One tablet a day, up to END.
export async function tookTablets(app: TestApp, code: string, amount: number, tablet: Tablet): Promise<void> {
  const { days, unit = 'mg', form } = tablet
  const body = typedIn(`Tablet ${code} ${form}`, [nutrientLine(code, amount, { unit, form })], { category: 'vitamin' })
  const { supplement } = await app.ask(supplements.save, { body })
  for (let back = 0; back < days; back++)
    await app.ask(intakes.save, { body: { supplementId: supplement.id, servings: 1, date: addDays(END, -back) } })
}
