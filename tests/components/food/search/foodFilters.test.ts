import { describe, expect, it } from 'vitest'
import { foodItem, type Item } from '@/components/food/items'
import { avoidedIn, lacksAllergens } from '@/components/food/avoidedIn'
import { NO_FILTERS, passes } from '@/components/food/search/foodFilters'
import type { Food } from '@/contracts/foods'
import { listedFood } from '../../../builders/listedFoods'

const SAFE = { ...NO_FILTERS, safe: true }
const AVOIDED = ['peanuts', 'milk']
const item = (scores: Food['scores']): Item => foodItem(listedFood({ scores }))

describe('without my allergens', () => {
  it('leaves out what contains one, and what may contain one', () => {
    expect(passes(item({ allergens: ['gluten', 'milk'] }), SAFE, AVOIDED)).toBe(false)
    expect(passes(item({ allergens: ['gluten'], traces: ['peanuts'] }), SAFE, AVOIDED)).toBe(false)
    expect(passes(item({ traces: ['peanuts'] }), SAFE, AVOIDED)).toBe(false)
    expect(passes(item({ allergens: ['gluten'], traces: ['nuts'] }), SAFE, AVOIDED)).toBe(true)
  })

  it('leaves out what states only something the app has no name for', () => {
    expect(passes(item({ allergens: ['fr:truc'] }), SAFE, AVOIDED)).toBe(false)
    expect(passes(item({ traces: ['fr:truc'] }), SAFE, AVOIDED)).toBe(false)
    expect(passes(item({ allergens: ['gluten', 'fr:truc'] }), SAFE, AVOIDED)).toBe(true)
  })

  it('leaves everything in while the switch is off', () => {
    expect(passes(item({ allergens: ['milk'] }), NO_FILTERS, AVOIDED)).toBe(true)
  })

  it('keeps a food that says nothing, and knows that it says nothing', () => {
    expect(passes(item({}), SAFE, AVOIDED)).toBe(true)
    expect(lacksAllergens(item({}))).toBe(true)
    expect(lacksAllergens(item({ allergens: [] }))).toBe(true)
    // "may contain nuts" alone does not say what is in it
    expect(lacksAllergens(item({ traces: ['nuts'] }))).toBe(true)
    expect(lacksAllergens(item({ allergens: ['gluten'] }))).toBe(false)
  })
})

describe('what a food says about the allergens of one person', () => {
  it('names only theirs, and what is in it before what may be', () => {
    expect(avoidedIn({ allergens: ['milk', 'gluten'], traces: ['peanuts'] }, AVOIDED)).toEqual({
      kind: 'contains',
      ids: ['milk'],
    })
    expect(avoidedIn({ allergens: ['gluten'], traces: ['peanuts', 'nuts'] }, AVOIDED)).toEqual({
      kind: 'mayContain',
      ids: ['peanuts'],
    })
  })

  it('says so when nothing is stated, and nothing when it is fine', () => {
    expect(avoidedIn({}, AVOIDED)).toEqual({ kind: 'notStated', ids: [] })
    expect(avoidedIn({ traces: ['nuts'] }, AVOIDED)).toEqual({ kind: 'notStated', ids: [] })
    expect(avoidedIn({ allergens: ['gluten'] }, AVOIDED)).toBeNull()
  })

  it('names what it has no name for as it is written', () => {
    expect(avoidedIn({ allergens: ['fr:truc'], traces: ['nuts'] }, AVOIDED)).toEqual({
      kind: 'other',
      ids: ['fr:truc'],
    })
    expect(avoidedIn({ allergens: ['fr:truc'], traces: ['milk'] }, AVOIDED)?.kind).toBe('mayContain')
  })

  it('says nothing to somebody who listed none', () => {
    expect(avoidedIn({}, [])).toBeNull()
    expect(avoidedIn({ allergens: ['milk'] }, [])).toBeNull()
  })
})
