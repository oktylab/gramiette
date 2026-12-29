import { readFileSync } from 'node:fs'
import { DsldLabel, supplementOf } from '@/clients/dsld/label'
import type { SupplementInput } from '@/contracts/supplements'
import type { NutrientMap } from '@/domain/nutrients'
import type { NormalizedSupplement } from '@/domain/supplements'
import type { GuideProduct } from '@/rules/supplements/guidesFor'
import type { Dose, LimitsOf } from '@/rules/supplements/overLimits'

type Line = SupplementInput['ingredients'][number]

// One of the labels the app ships with.
export function shippedLabel(id: string): NormalizedSupplement {
  const file = new URL(`../../src/data/foods/dsld/${id}.json`, import.meta.url)
  const label = supplementOf(DsldLabel.parse(JSON.parse(readFileSync(file, 'utf8'))))
  if (!label) throw new Error(`${file.pathname} is no label`)
  return label
}

// A product a person typed in, with these lines on its label.
export function typedIn(name: string, ingredients: Line[], more: Partial<SupplementInput> = {}): SupplementInput {
  return { name, category: 'other', form: 'tablet', servingQuantity: 1, servingUnit: 'tablet', ingredients, ...more }
}

export function nutrientLine(nutrientCode: string, amount: number, more: Partial<Line> = {}): Line {
  return { name: nutrientCode, amount, unit: 'mg', amountBasis: 'nutrient', nutrientCode, ...more }
}

export function product(name: string, category = 'other', ...lines: string[]): GuideProduct {
  const nothing = { form: null, unit: null, nutrientCode: null, elementalAmount: null }
  return { name, category, ingredients: lines.map((line) => ({ name: line, ...nothing })) }
}

export function dose(nutrients: NutrientMap, more: Partial<Dose> = {}): Dose {
  return { id: 'mine', name: 'Mine', product: product('Mine'), nutrients, at: null, counts: true, ...more }
}

const LIMITS: Partial<Record<string, ReturnType<LimitsOf>[number]>> = {
  caffeine: { perDay: 400, atOnce: 200, scope: 'total' },
  magnesium: { perDay: 250, atOnce: null, scope: 'supplements' },
  vitamin_a: { perDay: 3000, atOnce: null, scope: 'retinol' },
  vitamin_b9: { perDay: 1000, atOnce: null, scope: 'folic_acid' },
}

// Made up for the tests of the rules: the real ones belong to the reference values.
export const limitsOf: LimitsOf = (code) => [LIMITS[code] ?? []].flat()
