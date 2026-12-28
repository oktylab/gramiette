import { describe, expect, it } from 'vitest'
import {
  fillWithCarbs,
  gramsOf,
  gramsPerKg,
  macroKcal,
  sharesOf,
  SPLIT_IDS,
  splitOf,
  SPLITS,
} from '@/features/you/targets/macroMaths'

describe('daily targets', () => {
  it('macros and shares come from the same numbers', () => {
    const targets = { energy: 2000, protein: 160, carbohydrate: 160, fat: 80 }
    expect(macroKcal(targets)).toBe(2000)
    expect(sharesOf(targets)).toEqual({ protein: 32, carbohydrate: 32, fat: 36 })
    expect(sharesOf({ energy: 2000, protein: 160 })).toBeNull()
  })

  it('each preset adds up to the energy, to a few grams', () => {
    for (const id of SPLIT_IDS) {
      const { protein, carbohydrate, fat } = SPLITS[id]
      expect(protein + carbohydrate + fat, id).toBe(100)
      expect(Math.abs(macroKcal(gramsOf(2000, SPLITS[id])) - 2000), id).toBeLessThanOrEqual(20)
    }
  })

  it('a preset is known by its grams', () => {
    for (const id of SPLIT_IDS) {
      const shares = sharesOf({ energy: 2000, ...gramsOf(2000, SPLITS[id]) })
      expect(shares && splitOf(shares)).toBe(id)
    }
    expect(splitOf({ protein: 20, carbohydrate: 60, fat: 20 })).toBeUndefined()
  })

  it('grams per kg give the rest of the energy to carbs, and never less than none', () => {
    expect(gramsPerKg(2000, 80, { protein: 2, fat: 1 })).toEqual({ protein: 160, fat: 80, carbohydrate: 160 })
    expect(gramsPerKg(1000, 120, { protein: 2.5, fat: 1 }).carbohydrate).toBe(0)
  })

  it('what is missing is filled with carbs', () => {
    expect(fillWithCarbs({ energy: 2000, protein: 150, fat: 70 })).toMatchObject({ protein: 150, carbohydrate: 193 })
    expect(fillWithCarbs({ energy: 500, protein: 150, fat: 70 }).carbohydrate).toBe(0)
  })
})
