import type { NutrientCode, NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { kjToKcal, SODIUM_TO_SALT } from '@/domain/units'
import { energyLooksInconsistent } from '@/rules/nutrients/energyLooksInconsistent'
import type { LabelSet, Nutriments, OffProduct } from './product'

const MG = 1e3
const MICROGRAM = 1e6
// Nothing holds more in 100 g.
const MOST_KCAL = 900

// Their name, ours, and how many of our unit are in one of their grams.
const NAMES: [theirs: string, ours: NutrientCode, perGram: number][] = [
  ['energy-kcal', 'energy', 1],
  ['proteins', 'protein', 1],
  ['carbohydrates', 'carbohydrate', 1],
  ['sugars', 'sugars', 1],
  ['starch', 'starch', 1],
  ['fat', 'fat', 1],
  ['saturated-fat', 'saturated_fat', 1],
  ['monounsaturated-fat', 'monounsaturated_fat', 1],
  ['polyunsaturated-fat', 'polyunsaturated_fat', 1],
  ['trans-fat', 'trans_fat', 1],
  ['alpha-linolenic-acid', 'omega3_ala', 1],
  ['eicosapentaenoic-acid', 'omega3_epa', MG],
  ['docosahexaenoic-acid', 'omega3_dha', MG],
  ['cholesterol', 'cholesterol', MG],
  ['fiber', 'fibre', 1],
  ['sodium', 'sodium', MG],
  ['potassium', 'potassium', MG],
  ['calcium', 'calcium', MG],
  ['magnesium', 'magnesium', MG],
  ['phosphorus', 'phosphorus', MG],
  ['iron', 'iron', MG],
  ['zinc', 'zinc', MG],
  ['copper', 'copper', MG],
  ['manganese', 'manganese', MG],
  ['selenium', 'selenium', MICROGRAM],
  ['iodine', 'iodine', MICROGRAM],
  ['vitamin-a', 'vitamin_a', MICROGRAM],
  ['vitamin-b1', 'vitamin_b1', MG],
  ['vitamin-b2', 'vitamin_b2', MG],
  ['vitamin-pp', 'vitamin_b3', MG],
  ['pantothenic-acid', 'vitamin_b5', MG],
  ['vitamin-b6', 'vitamin_b6', MG],
  ['biotin', 'vitamin_b7', MICROGRAM],
  ['vitamin-b9', 'vitamin_b9', MICROGRAM],
  ['vitamin-b12', 'vitamin_b12', MICROGRAM],
  ['vitamin-c', 'vitamin_c', MG],
  ['vitamin-d', 'vitamin_d', MICROGRAM],
  ['vitamin-e', 'vitamin_e', MG],
  ['vitamin-k', 'vitamin_k', MICROGRAM],
  ['caffeine', 'caffeine', MG],
]

// What a value is worked out from when the label has another one instead.
const INSTEAD: [theirs: string, ours: NutrientCode, workOut: (stated: number) => number][] = [
  ['energy-kj', 'energy', kjToKcal],
  ['energy', 'energy', kjToKcal],
  ['salt', 'sodium', (grams) => (grams / SODIUM_TO_SALT) * MG],
]

const UNITS_IN_GRAM: Partial<Record<string, number>> = { mg: MG, µg: MICROGRAM, mcg: MICROGRAM, ug: MICROGRAM }

const LABEL_SOURCES = ['packaging', 'manufacturer']

export interface Values {
  nutrients: NutrientMap
  flags: NutrientFlags
}
type Preparation = 'as_sold' | 'prepared'
type Per = '100g' | 'serving'
type StatedFor = Per | `prepared_${Per}`

export const isEmpty = ({ nutrients }: Values): boolean => Object.keys(nutrients).length === 0

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function valuesFor(stated: Nutriments, per: StatedFor): Values {
  const nutrients: NutrientMap = {}
  const flags: NutrientFlags = {}
  for (const [theirs, ours, perGram] of NAMES) {
    const value = stated[`${theirs}_${per}`]
    if (typeof value === 'number') nutrients[ours] = value * perGram
  }
  for (const [theirs, ours, workOut] of INSTEAD) {
    const value = stated[`${theirs}_${per}`]
    if (typeof value !== 'number' || nutrients[ours] !== undefined) continue
    nutrients[ours] = workOut(value)
    flags[ours] = 'derived'
  }
  return { nutrients, flags }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the label states, in the older format whichever of the two the product came in.
export function nutriments(product: OffProduct, preparation: Preparation): Nutriments {
  if (Object.keys(product.nutriments).length) return product.nutriments
  const sets = labelSets(product, preparation)
  const per = (unit: string): LabelSet[] => sets.filter((set) => set.per === unit)
  const base = bestSet(per('100g').filter(possible)) ?? bestSet(per('100ml').filter(possible))
  const prefix = preparation === 'prepared' ? 'prepared_' : ''
  return {
    ...inOldFormat(base, `${prefix}100g`),
    ...inOldFormat(bestSet(per('serving')), `${prefix}serving`),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Their own estimates ("estimate", and the aggregated set, which mixes them in) are no label values and stay out.
export function labelSets({ nutrition }: OffProduct, preparation: Preparation): LabelSet[] {
  return nutrition.filter((set) => LABEL_SOURCES.includes(set.source) && (set.preparation || 'as_sold') === preparation)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inOldFormat(set: LabelSet | undefined, per: string): Nutriments {
  const stated = Object.entries(set?.nutrients ?? {}).map(([name, { value, unit: written }]) => {
    const unit = written.toLowerCase()
    return [`${oldName(name, unit)}_${per}`, value === null ? null : value / (UNITS_IN_GRAM[unit] ?? 1)] as const
  })
  return Object.fromEntries(stated.filter(([, value]) => value !== null))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Energy goes by its unit, whatever it is called.
function oldName(name: string, unit: string): string {
  if (name === 'energy-kcal' || unit === 'kcal') return 'energy-kcal'
  return name === 'energy' || unit === 'kj' ? 'energy-kj' : name
}

const valuesOf = (set: LabelSet): Values => valuesFor(inOldFormat(set, '100g'), '100g')

const possible = (set: LabelSet): boolean => (valuesOf(set).nutrients.energy ?? 0) <= MOST_KCAL

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two sets of one product can contradict each other (386 and 72 kcal). The one whose calories agree with its own protein,
// carbohydrate and fat is believed; among equals the packaging, then the manufacturer.
function bestSet(sets: LabelSet[]): LabelSet | undefined {
  const rank = new Map(sets.map((set) => [set, doubt(valuesOf(set).nutrients)]))
  return sets.toSorted(
    (a, b) =>
      (rank.get(a) ?? 0) - (rank.get(b) ?? 0) || LABEL_SOURCES.indexOf(a.source) - LABEL_SOURCES.indexOf(b.source),
  )[0]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function doubt(nutrients: NutrientMap): number {
  if (nutrients.energy === undefined) return 2
  if (energyLooksInconsistent(nutrients)) return 3
  const whole = [nutrients.protein, nutrients.carbohydrate, nutrients.fat].every((value) => value !== undefined)
  return whole ? 0 : 1
}
