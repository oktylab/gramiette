import { describe, expect, it } from 'vitest'
import { interactionsOf } from '@/rules/supplements/interactions'
import type { Dose } from '@/rules/supplements/overLimits'
import { dose, product } from '../../builders/supplements'

const HOUR = 3_600_000

const iron = (more: Partial<Dose> = {}): Dose => dose({ iron: 14 }, more)
const calcium = (mg: number, more: Partial<Dose> = {}): Dose =>
  dose({ calcium: mg }, { id: 'ca', name: 'Calcium 500', ...more })
const found = (one: Dose, ...others: Dose[]): object[] =>
  interactionsOf(one, others).map(({ rule, with: other }) => ({ level: rule.level, wiki: rule.wiki, with: other }))

describe('interactions', () => {
  it('says to space out iron and calcium, whichever is taken second', () => {
    expect(found(iron(), calcium(500))).toEqual([{ level: 'tip', with: 'Calcium 500', wiki: 'iron' }])
    expect(found(calcium(500), iron({ id: 'fe', name: 'Iron' }))).toMatchObject([{ with: 'Iron' }])
  })

  it('is quiet when they are hours apart, or the calcium is a trace', () => {
    expect(found(iron({ at: 0 }), calcium(500, { at: 5 * HOUR }))).toEqual([])
    expect(found(iron({ at: 0 }), calcium(500, { at: HOUR }))).toHaveLength(1)
    expect(found(iron(), calcium(50))).toEqual([])
  })

  it('is quiet about a product with itself', () => {
    const both = dose({ iron: 14, calcium: 500 })
    expect(found(both, both)).toEqual([])
  })

  it('counts a planned dose', () => {
    expect(found(iron(), calcium(500, { counts: false }))).toHaveLength(1)
  })

  it('cautions about caffeine with a fat burner', () => {
    const burner = dose({}, { id: 'fb', name: 'Shred', product: product('Shred', 'other', 'Synephrine', 'Rhodiola') })
    expect(found(dose({ caffeine: 100 }), burner)).toMatchObject([{ level: 'care', with: 'Shred' }])
  })
})
