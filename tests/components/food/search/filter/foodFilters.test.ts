import { describe, expect, it as base } from 'vitest'
import { foodItem, type Item } from '@/components/food/item/items'
import { avoidedIn, lacksAllergens } from '@/components/food/item/avoidedIn'
import { NO_FILTERS, passes } from '@/components/food/search/filter/foodFilters'
import type { Food } from '@/contracts/foods'
import { listedFood } from '../../../../plugins/builders/listedFoods'

/** `item(scores)`: a food that states these; `safe`: the filter for them; `avoided`: what the person avoids */
const it = base
  .extend(
    'item',
    () =>
      (scores: Food['scores']): Item =>
        foodItem(listedFood({ scores })),
  )
  .extend('safe', { ...NO_FILTERS, safe: true })
  .extend('avoided', ['peanuts', 'milk'])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('passes, without my allergens', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out what contains one, and what may contain one', ({ item, safe, avoided }) => {
    expect(passes(item({ allergens: ['gluten', 'milk'] }), safe, avoided)).toBe(false)
    expect(passes(item({ allergens: ['gluten'], traces: ['peanuts'] }), safe, avoided)).toBe(false)
    expect(passes(item({ traces: ['peanuts'] }), safe, avoided)).toBe(false)
    expect(passes(item({ allergens: ['gluten'], traces: ['nuts'] }), safe, avoided)).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out what states only something the app has no name for', ({ item, safe, avoided }) => {
    expect(passes(item({ allergens: ['fr:truc'] }), safe, avoided)).toBe(false)
    expect(passes(item({ traces: ['fr:truc'] }), safe, avoided)).toBe(false)
    expect(passes(item({ allergens: ['gluten', 'fr:truc'] }), safe, avoided)).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves everything in while the switch is off', ({ item, avoided }) => {
    expect(passes(item({ allergens: ['milk'] }), NO_FILTERS, avoided)).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a food that says nothing, and knows that it says nothing', ({ item, safe, avoided }) => {
    expect(passes(item({}), safe, avoided)).toBe(true)
    expect(lacksAllergens(item({}))).toBe(true)
    expect(lacksAllergens(item({ allergens: [] }))).toBe(true)
    // "may contain nuts" alone does not say what is in it
    expect(lacksAllergens(item({ traces: ['nuts'] }))).toBe(true)
    expect(lacksAllergens(item({ allergens: ['gluten'] }))).toBe(false)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('avoidedIn, what a food says about the allergens of one person', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names only theirs, and what is in it before what may be', ({ avoided }) => {
    expect(avoidedIn({ allergens: ['milk', 'gluten'], traces: ['peanuts'] }, avoided)).toEqual({
      kind: 'contains',
      ids: ['milk'],
    })
    expect(avoidedIn({ allergens: ['gluten'], traces: ['peanuts', 'nuts'] }, avoided)).toEqual({
      kind: 'mayContain',
      ids: ['peanuts'],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says so when nothing is stated, and nothing when it is fine', ({ avoided }) => {
    expect(avoidedIn({}, avoided)).toEqual({ kind: 'notStated', ids: [] })
    expect(avoidedIn({ traces: ['nuts'] }, avoided)).toEqual({ kind: 'notStated', ids: [] })
    expect(avoidedIn({ allergens: ['gluten'] }, avoided)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names what it has no name for as it is written', ({ avoided }) => {
    expect(avoidedIn({ allergens: ['fr:truc'], traces: ['nuts'] }, avoided)).toEqual({
      kind: 'other',
      ids: ['fr:truc'],
    })
    expect(avoidedIn({ allergens: ['fr:truc'], traces: ['milk'] }, avoided)?.kind).toBe('mayContain')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says nothing to somebody who listed none', () => {
    expect(avoidedIn({}, [])).toBeNull()
    expect(avoidedIn({ allergens: ['milk'] }, [])).toBeNull()
  })
})
