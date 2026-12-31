import type { FoodMark } from '@/shared/enums/foodSources'
import { describe, expect, it } from 'vitest'
import { noteOf, sourceName } from '@/frontend/utils/foods/foodFacts'
import { translator } from '@/shared/i18n/language/translator'
import { sheetFood } from '../../../plugins/builders/sheetFoods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('noteOf, what may be wrong with the numbers of a food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is one thing at most, the worst first', () => {
    const qualityFlags: FoodMark[] = ['energy_inconsistent', 'implausible']
    expect(noteOf(sheetFood())).toBeNull()
    expect(noteOf(sheetFood({ qualityFlags: ['energy_inconsistent'] }))).toBe('food.note.energy')
    expect(noteOf(sheetFood({ qualityFlags }))).toBe('food.note.implausible')
    expect(noteOf(sheetFood({ qualityFlags, basis: { basisUnit: 'g', nutrients: {} } }))).toBe('food.note.none')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('sourceName, where a food comes from', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the table, the file, or who made it', () => {
    const t = translator('en')
    expect(sourceName(sheetFood({ source: 'ciqual' }), t)).toBe('Anses-Ciqual')
    expect(sourceName(sheetFood({ source: 'csv', attribution: 'my foods.csv: imported' }), t)).toBe('my foods.csv')
    expect(sourceName(sheetFood({ source: 'user' }), t)).toBe('You')
    expect(sourceName(sheetFood({ source: 'recipe' }), t)).toBe('Your recipe')
    expect(sourceName(sheetFood({ source: 'drink' }), t)).toBe('Typical values')
  })
})
