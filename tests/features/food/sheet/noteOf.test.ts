import { describe, expect, it } from 'vitest'
import { noteOf } from '@/features/food/sheet/noteOf'
import { sourceName } from '@/features/food/sheet/sourceName'
import { translator } from '@/i18n'
import { sheetFood } from '../../../builders/sheetFoods'

const t = translator('en')

describe('what may be wrong with the numbers of a food', () => {
  it('is one thing at most, the worst first', () => {
    const qualityFlags = ['energy_inconsistent', 'implausible']
    expect(noteOf(sheetFood())).toBeNull()
    expect(noteOf(sheetFood({ qualityFlags: ['energy_inconsistent'] }))).toBe('food.note.energy')
    expect(noteOf(sheetFood({ qualityFlags }))).toBe('food.note.implausible')
    expect(noteOf(sheetFood({ qualityFlags, basis: { basisUnit: 'g', nutrients: {} } }))).toBe('food.note.none')
  })
})

describe('where a food comes from', () => {
  it('is the table, the file, or who made it', () => {
    expect(sourceName(sheetFood({ source: 'ciqual' }), t)).toBe('Anses-Ciqual')
    expect(sourceName(sheetFood({ source: 'csv', attribution: 'my foods.csv: imported' }), t)).toBe('my foods.csv')
    expect(sourceName(sheetFood({ source: 'user' }), t)).toBe('You')
    expect(sourceName(sheetFood({ source: 'recipe' }), t)).toBe('Your recipe')
    expect(sourceName(sheetFood({ source: 'drink' }), t)).toBe('Typical values')
  })
})
