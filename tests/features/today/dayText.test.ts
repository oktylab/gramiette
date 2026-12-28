import { describe, expect, it } from 'vitest'
import type { DayEntry, DiaryDay } from '@/contracts/diary'
import type { MacroTargets } from '@/domain/targets'
import { dayText } from '@/features/today/dayText'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'
import { dayEntryOf, dayOf } from '../../builders/diary'

const NOTHING = { totals: {}, flags: {}, missing: {}, count: 0 }
const SUMS = { ...NOTHING, totals: { energy: 310, protein: 11 } }

const food = (name: string, energy?: number): DayEntry =>
  dayEntryOf({ name, amount: 60, nutrients: energy === undefined ? {} : { energy } })

const day = (over: Partial<DiaryDay> = {}): DiaryDay =>
  dayOf({
    meals: [
      { id: 'breakfast', name: 'Breakfast', entries: [food('Porridge', 310), food('Tea')], subtotal: SUMS },
      { id: 'lunch', name: 'Lunch', entries: [], subtotal: NOTHING },
    ],
    totals: { food: SUMS, supplements: NOTHING, combined: SUMS },
    ...over,
  })

const textOf = (shown: DiaryDay, targets: MacroTargets | null = null): string =>
  dayText(
    { title: 'Monday', day: shown, targets },
    translator('en'),
    makeFormat({ locale: 'en', unitSystem: 'metric', energyUnit: 'kcal' }),
  )

describe('a day as text', () => {
  it('lists the meals that have food, with what is known only', () => {
    expect(textOf(day()).split('\n')).toEqual([
      'Monday',
      '310 kcal, Protein 11 g',
      '',
      'Breakfast',
      '60 g Porridge, 310 kcal',
      '60 g Tea',
    ])
  })

  it('says "at least" of a sum in which something does not say', () => {
    const least = { ...SUMS, flags: { energy: 'partial' as const }, missing: { energy: 1 }, count: 2 }
    const [, sums] = textOf(day({ totals: { food: least, supplements: NOTHING, combined: least } })).split('\n')
    expect(sums).toBe('at least 310 kcal, Protein 11 g')
  })

  it('says the target and the note when there are some', () => {
    const noted = day({ day: { status: null, tags: [], note: ' Long walk ' } })
    const text = textOf(noted, { energy: 2000, protein: 120 })
    expect(text).toContain('Target: 2,000 kcal, Protein 120 g')
    expect(text.endsWith('\n\nLong walk')).toBe(true)
  })
})
