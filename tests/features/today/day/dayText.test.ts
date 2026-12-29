import { describe, expect, it as base } from 'vitest'
import type { DiaryDay } from '@/contracts/diary'
import type { MacroTargets } from '@/domain/targets'
import { dayText } from '@/features/today/day/dayText'
import { translator } from '@/i18n'
import { dayEntryOf, dayOf } from '../../../plugins/builders/diary'
import { formatOf } from '../../../plugins/builders/formats'

/** `sums`: what the day adds up to; `textOf(over, targets)`: the text of a Monday with porridge and tea for breakfast */
const it = base
  .extend('sums', { totals: { energy: 310, protein: 11 }, flags: {}, missing: {}, count: 0 })
  .extend('textOf', ({ sums }) => (over: Partial<DiaryDay> = {}, targets: MacroTargets | null = null): string => {
    const entries = [
      dayEntryOf({ name: 'Porridge', amount: 60, nutrients: { energy: 310 } }),
      dayEntryOf({ name: 'Tea', amount: 60 }),
    ]
    const nothing = { totals: {}, flags: {}, missing: {}, count: 0 }
    const meals = [
      { id: 'breakfast', name: 'Breakfast', entries, subtotal: sums },
      { id: 'lunch', name: 'Lunch', entries: [], subtotal: nothing },
    ]
    const day = dayOf({ meals, totals: sums, ...over })
    return dayText({ title: 'Monday', day, targets }, translator('en'), formatOf())
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('dayText, a day as text', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists the meals that have food, with what is known only', ({ textOf }) => {
    expect(textOf().split('\n')).toEqual([
      'Monday',
      '310 kcal, Protein 11 g',
      '',
      'Breakfast',
      '60 g Porridge, 310 kcal',
      '60 g Tea',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says "at least" of a sum in which something does not say', ({ sums, textOf }) => {
    const least = { ...sums, flags: { energy: 'partial' as const }, missing: { energy: 1 }, count: 2 }
    const [, said] = textOf({ totals: least }).split('\n')
    expect(said).toBe('at least 310 kcal, Protein 11 g')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says the target and the note when there are some', ({ textOf }) => {
    const noted = { status: null, tags: [], note: ' Long walk ' }
    const text = textOf({ day: noted }, { energy: 2000, protein: 120 })
    expect(text).toContain('Target: 2,000 kcal, Protein 120 g')
    expect(text.endsWith('\n\nLong walk')).toBe(true)
  })
})
