import { describe, expect, it } from 'vitest'
import type { SupplementSnapshot } from '@/domain/supplements'
import { niacinOf, towardsLimit, towardsNeed } from '@/rules/nutrients/forms'
import { supplementContribution } from '@/rules/supplements/contribution'
import { labelLine } from '@/rules/supplements/labelLine'

type Ingredient = SupplementSnapshot['ingredients'][number]
type Told = [name: string, amount: number, unit: string]

const row = ([name, amount, unit]: Told): Ingredient =>
  labelLine({ name, amount, unit, amountBasis: 'nutrient', nutrientCode: 'vitamin_b9' })

// What some servings of a label count for, by the way of the app: the amount of the day, then the need and the limit.
function counted(lines: Told[], servings = 1): { need: number; limit: number } {
  const rows = lines.map(row)
  const stated = supplementContribution({ ingredients: rows }, servings).nutrients.vitamin_b9 ?? NaN
  const limit = towardsLimit(rows, 'vitamin_b9', stated, 'folic_acid')
  return { need: Math.round(towardsNeed(rows, 'vitamin_b9', stated)), limit: Math.round(limit) }
}

// FDA, Converting Units of Measure for Folate (2019): µg DFE = natural folate + 1.7 x folic acid, and the same for
// methylfolate (L-5-MTHF). https://www.fda.gov/media/129863/download
// EFSA 2023, doi 10.2903/j.efsa.2023.8353: the limit is for folic acid and methylfolate together, in µg of folic acid.
describe('folate and folic acid in rows of their own', () => {
  it.each<[string, Told[], number, number]>([
    // example 4 of the FDA: 400 x 1.7 = 680
    [
      'the total and the folic acid that makes it',
      [
        ['Folate', 680, 'mcg DFE'],
        ['Folic acid', 400, 'mcg'],
      ],
      680,
      400,
    ],
    [
      'the same the other way round',
      [
        ['Folic acid', 400, 'mcg'],
        ['Folate', 680, 'mcg DFE'],
      ],
      680,
      400,
    ],
    // NIH label 213414, rounded by the 0.6 of the FDA: what is stated stays
    [
      'a total that was rounded',
      [
        ['Folate', 800, 'mcg DFE'],
        ['Folic Acid', 480, 'mcg'],
      ],
      800,
      480,
    ],
    // 50 + 100 x 1.7 = 220
    [
      'natural folate is in the total and not in the limit',
      [
        ['Folate', 220, 'mcg DFE'],
        ['Folic acid', 100, 'mcg'],
      ],
      220,
      100,
    ],
    // example 6 of the FDA: 50 + 100 x 1.7 + 150 x 1.7 = 475
    [
      'folic acid and methylfolate add up for the limit',
      [
        ['Folate', 475, 'mcg DFE'],
        ['Folic acid', 100, 'mcg'],
        ['L-5-MTHF', 150, 'mcg'],
      ],
      475,
      250,
    ],
    [
      'the same folic acid in both units is one amount',
      [
        ['Folic acid', 680, 'mcg DFE'],
        ['Folic acid', 400, 'mcg'],
      ],
      680,
      400,
    ],
    [
      'a total in plain µg, all of it folic acid',
      [
        ['Folate', 400, 'mcg'],
        ['Folic acid', 400, 'mcg'],
      ],
      680,
      400,
    ],
    ['folate alone names no form, and none is guessed', [['Folate', 680, 'mcg DFE']], 680, 0],
  ])('%s', (_, rows, need, limit) => {
    expect(counted(rows)).toEqual({ need, limit })
  })

  it('goes by the servings', () => {
    const rows: Told[] = [
      ['Folate', 680, 'mcg DFE'],
      ['Folic acid', 400, 'mcg'],
    ]
    expect(counted(rows, 3)).toEqual({ need: 2040, limit: 1200 })
    expect(counted(rows, 0.5)).toEqual({ need: 340, limit: 200 })
  })

  it('is nothing for a row of zero', () => {
    expect(counted([['Folic acid', 0, 'mcg']])).toEqual({ need: 0, limit: 0 })
  })
})

// EFSA, overview of upper levels, version 11 (2025), note e: "ULs apply to preformed vitamin A, i.e. retinol and retinyl
// esters". https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf
// Health Canada, reference values for vitamins, note 3: "UL as preformed vitamin A only."
describe('vitamin A in rows of its own', () => {
  type Named = [name: string, form: string | null, amount: number]
  const retinolIn = (lines: Named[], servings = 1): number => {
    const rows = lines.map(([name, form, amount]) =>
      labelLine({ name, form, amount, unit: 'mcg', amountBasis: 'nutrient', nutrientCode: 'vitamin_a' }),
    )
    const stated = supplementContribution({ ingredients: rows }, servings).nutrients.vitamin_a ?? NaN
    return towardsLimit(rows, 'vitamin_a', stated, 'retinol')
  }

  it.each<[string, Named[], number]>([
    [
      'the retinol under a total counts, not the total',
      [
        ['Vitamin A', null, 3600],
        ['Retinol', null, 3300],
      ],
      3300,
    ],
    [
      'a total that names both forms does not count, the retinol under it does',
      [
        ['Vitamin A', 'beta-carotene, retinyl palmitate', 3600],
        ['Retinol', null, 600],
      ],
      600,
    ],
    [
      'two esters under a total add up',
      [
        ['Vitamin A', null, 3600],
        ['Retinyl palmitate', null, 2000],
        ['Retinyl acetate', null, 1500],
      ],
      3500,
    ],
    [
      'the same retinol named twice is one amount',
      [
        ['Vitamin A', 'retinyl palmitate', 3300],
        ['Retinol', null, 3300],
      ],
      3300,
    ],
    [
      'beta-carotene under a total is nothing',
      [
        ['Vitamin A', null, 800],
        ['Beta-carotene', null, 400],
      ],
      0,
    ],
    [
      'both forms in one row do not say how much is retinol',
      [['Vitamin A', 'Beta-Carotene, Retinyl Acetate', 1500]],
      0,
    ],
    ['a total alone names no form', [['Vitamin A', null, 3600]], 0],
  ])('%s', (_, lines, retinol) => {
    expect(retinolIn(lines)).toBe(retinol)
  })

  it('goes by the servings', () => {
    const lines: Named[] = [
      ['Vitamin A', null, 3600],
      ['Retinol', null, 3300],
    ]
    expect(retinolIn(lines, 2)).toBe(6600)
  })
})

// SCF 2002, 5: "Because of the difference in adverse effect profiles, different upper levels should be" set for the two:
// nicotinic acid 10 mg, nicotinamide 900 mg. https://ec.europa.eu/food/fs/sc/scf/out80j_en.pdf
// Health Canada, note 11: 35 mg, "only to synthetic forms obtained from supplements, fortified foods, or a combination".
describe('niacin in rows of its own', () => {
  type Named = [name: string, form: string | null, amount: number]
  const rowsOf = (lines: Named[]): Ingredient[] =>
    lines.map(([name, form, amount]) =>
      labelLine({ name, form, amount, unit: 'mg', amountBasis: 'nutrient', nutrientCode: 'vitamin_b3' }),
    )

  it.each<[string, Named[], number, number]>([
    [
      'the nicotinic acid under a total in mg NE',
      [
        ['Niacin', null, 50],
        ['Nicotinic acid', null, 20],
      ],
      0,
      20,
    ],
    [
      'both forms side by side',
      [
        ['Nicotinamide', null, 480],
        ['Nicotinic acid', null, 20],
      ],
      480,
      20,
    ],
    [
      'the same nicotinamide twice is one amount',
      [
        ['Vitamin B3', 'as niacinamide', 500],
        ['Nicotinamide', null, 500],
      ],
      500,
      0,
    ],
    ['both forms in one row do not say how much is which', [['Niacin', 'Niacinamide, Nicotinic acid', 500]], 0, 0],
    ['a total alone names no form', [['Niacin', null, 50]], 0, 0],
  ])('%s', (_, lines, nicotinamide, nicotinicAcid) => {
    const amount = Math.max(...lines.map((line) => line[2]))
    expect(niacinOf(rowsOf(lines), amount)).toEqual({ nicotinamide, nicotinic_acid: nicotinicAcid })
  })

  it('one limit for both forms holds both, once', () => {
    const total = (lines: Named[], amount: number): number =>
      towardsLimit(rowsOf(lines), 'vitamin_b3', amount, 'supplements')
    const forms: Named[] = [
      ['Nicotinamide', null, 20],
      ['Nicotinic acid', null, 18],
    ]
    expect(total(forms, 20)).toBe(38)
    expect(total([['Niacin', null, 38], ...forms], 38)).toBe(38)
    expect(total([['Niacin', null, 50]], 50)).toBe(50)
  })
})
