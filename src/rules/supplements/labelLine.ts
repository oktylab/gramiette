import { type Compound, COMPOUNDS } from '@/config/compounds'
import { LETTERS } from '@/config/letters'
import { isNutrientCode, type NutrientCode, unitOf } from '@/domain/nutrients'
import type { AmountBasis, LabelLine } from '@/domain/supplements'
import { convertNutrientMass, parseNutrientUnit } from '@/domain/units'
import { nutrientShare } from './nutrientShare'
import { inNutrientUnit } from './inNutrientUnit'

export interface ToldLine {
  name: string
  amount: number | null
  unit: string | null
  form?: string | null
  amountBasis: AmountBasis
  nutrientCode?: string | null
  /** one of the compounds whose nutrient can be worked out */
  compoundId?: string | null
  /** the nutrient in a compound, when the label states it as well */
  declaredElemental?: { amount: number; unit: string } | null
  notes?: string | null
}

type Elemental = Pick<LabelLine, 'elementalAmount' | 'elementalSource'>

const UNKNOWN: Elemental = { elementalAmount: null, elementalSource: null }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One line of a label with how much of the nutrient is in it, as far as that is stated or exact.
export function labelLine(told: ToldLine): LabelLine {
  const compound = COMPOUNDS.find(({ id }) => id === told.compoundId)
  const stated = told.nutrientCode && isNutrientCode(told.nutrientCode) ? told.nutrientCode : null
  const nutrientCode = told.amountBasis === 'compound' && compound ? compound.nutrient : stated
  return {
    name: told.name.trim().slice(0, LETTERS.ingredient),
    amount: told.amount,
    unit: told.unit,
    form: told.form?.trim() || (compound?.name ?? null),
    amountBasis: told.amountBasis,
    nutrientCode,
    ...elementalOf(told, nutrientCode, compound),
    notes: told.notes ?? null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function elementalOf(told: ToldLine, code: NutrientCode | null, compound?: Compound): Elemental {
  const { amountBasis, amount, unit, declaredElemental: declared } = told
  if (amountBasis === 'nutrient' && code && amount !== null && unit) {
    const read = inNutrientUnit(code, amount, unit)
    return read
      ? { elementalAmount: read.value, elementalSource: read.calculated ? 'calculated' : 'declared' }
      : UNKNOWN
  }
  if (amountBasis !== 'compound') return UNKNOWN
  if (code && declared) {
    const read = inNutrientUnit(code, declared.amount, declared.unit)
    return read ? { elementalAmount: read.value, elementalSource: 'declared' } : UNKNOWN
  }
  return compound && amount !== null && unit ? inCompound(compound, amount, unit) : UNKNOWN
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inCompound(compound: Compound, amount: number, written: string): Elemental {
  const ours = unitOf(compound.nutrient)
  const theirs = parseNutrientUnit(written)
  if (theirs === null || theirs === 'kj' || theirs === 'kcal' || ours === 'kcal') return UNKNOWN
  const nutrient = amount * nutrientShare(compound)
  return { elementalAmount: convertNutrientMass(nutrient, theirs, ours), elementalSource: 'calculated' }
}
