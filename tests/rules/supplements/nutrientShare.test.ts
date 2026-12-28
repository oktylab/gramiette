import { describe, expect, it } from 'vitest'
import { COMPOUNDS } from '@/config/compounds'
import { atomsIn, nutrientShare } from '@/rules/supplements/nutrientShare'

describe('the atoms of a formula', () => {
  it.each([
    ['NaCl', { Na: 1, Cl: 1 }],
    ['Zn(C2H4NO2)2', { Zn: 1, C: 4, H: 8, N: 2, O: 4 }],
    ['Ca3(C6H5O7)2·4H2O', { Ca: 3, C: 12, H: 18, O: 18 }],
    ['C4H9N3O2·HCl', { C: 4, H: 10, N: 3, O: 2, Cl: 1 }],
  ])('%s', (formula, atoms) => {
    expect(Object.fromEntries(atomsIn(formula))).toEqual(atoms)
  })
})

describe('the nutrient in a compound', () => {
  it.each([
    // 22.99 of 22.99 + 35.45
    ['sodium_chloride', 0.3934],
    // 55.845 of 55.845 + 32.06 + 4 x 15.999 + 7 x 18.015
    ['ferrous_sulfate_heptahydrate', 0.2009],
    // three times 40.078 = 120.234 of 120.234 + 2 x 189.099 + 4 x 18.015
    ['calcium_citrate_tetrahydrate', 0.2108],
    // 131.135 of 131.135 + 18.015: all of the creatine counts, not one of its atoms
    ['creatine_monohydrate', 0.8792],
  ])('%s: %f of its weight', (id, share) => {
    const [compound] = COMPOUNDS.filter((known) => known.id === id)
    expect(compound && nutrientShare(compound)).toBeCloseTo(share, 4)
  })

  it('has a share in each of the known ones', () => {
    for (const compound of COMPOUNDS) {
      const share = nutrientShare(compound)
      expect(share > 0.05 && share < 1, compound.id).toBe(true)
    }
    expect(new Set(COMPOUNDS.map(({ id }) => id)).size).toBe(COMPOUNDS.length)
  })
})
