import { describe, expect, it } from 'vitest'
import { sumNutrients } from '@/rules/nutrients/sumNutrients'

const bread = { nutrients: { energy: 240, fibre: 6, iron: 2 } }
const butter = { nutrients: { energy: 75, fibre: 0 } }
const jam = { nutrients: { energy: 50 } }

describe('the sum of several foods', () => {
  it('is exact for what all of them state', () => {
    const { totals, flags, missing, count } = sumNutrients([bread, butter])
    expect(totals).toMatchObject({ energy: 315, fibre: 6 })
    expect([flags.energy, flags.fibre, missing.energy, count]).toEqual([undefined, undefined, undefined, 2])
  })

  it('is the least it can be for what only some state, and says how many do not', () => {
    const { totals, flags, missing } = sumNutrients([bread, butter, jam])
    expect(totals.iron).toBe(2)
    expect(flags).toEqual({ fibre: 'partial', iron: 'partial' })
    expect(missing).toEqual({ fibre: 1, iron: 2 })
  })

  it('has no zero for what none states, and one for what is 0 in each', () => {
    const { totals } = sumNutrients([butter, { nutrients: { fibre: 0 } }])
    expect(totals.fibre).toBe(0)
    expect(totals).not.toHaveProperty('iron')
    expect(sumNutrients([])).toEqual({ totals: {}, flags: {}, missing: {}, count: 0 })
  })
})

describe('what is said of a part', () => {
  const guessed = { nutrients: { energy: 300, iron: 1 }, flags: { energy: 'estimated', iron: 'trace' } } as const

  it('is said of the sum when it was estimated, and not when it only tells where a number is from', () => {
    expect(sumNutrients([bread, guessed]).flags).toEqual({ energy: 'estimated', fibre: 'partial' })
  })

  it('makes the sum a least when the part was one, though every food states the nutrient', () => {
    const stew = { nutrients: { energy: 400 }, flags: { energy: 'partial' } } as const
    const { flags, missing } = sumNutrients([guessed, stew])
    expect(flags.energy).toBe('partial')
    expect(missing).toEqual({ iron: 1 })
  })
})
