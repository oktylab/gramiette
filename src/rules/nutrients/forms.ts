import type { NutrientCode } from '@/domain/nutrients'
import type { LimitScope, NiacinForm } from '@/domain/references'
import { sum } from '@/domain/numbers'
import { FOLIC_ACID_FACTOR } from './referenceData'

// The form of a vitamin decides what counts towards an upper limit, and how much folate a tablet gives. A label that does
// not say is not guessed.
export interface LabelRow {
  name: string
  form: string | null
  unit: string | null
  nutrientCode: string | null
  elementalAmount: number | null
}

interface Folate {
  dfe: number
  folicAcid: number
}

// methylfolate counts like folic acid, for the limit and for the 1.7 (EFSA 2023, doses up to 400 µg)
const FOLIC =
  /folic acid|acide folique|methyl ?-?folate|methyltetrahydrofol|m[ée]thylt[ée]trahydrofol|5-?mthf|levomefol/i
const RETINOL = /r[ée]tin(ol|yl)/i
const CAROTENE = /carot[eéè]n/i
const NICOTINAMIDE = /nicotinamid|niacinamid/i
const NICOTINIC_ACID = /nicotinic acid|acide nicotinique/i
const FOLATE_EQUIVALENTS = /dfe|efa/i

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Folate of a supplement as dietary folate equivalents, and the folic acid in it in plain µg. `amount` is of the largest
// row. US labels state the total in equivalents and the folic acid in it below (21 CFR 101.9(c)(8)(vii)), so the rows name
// the same folate again and are never added up; without such a total the row that gives most is it.
export function folateOf(rows: LabelRow[], amount: number): Folate {
  const stated = rowsOf(rows, 'vitamin_b9')
  const largest = stated[0]?.elementalAmount
  if (!largest) return { dfe: amount, folicAcid: 0 }
  const taken = (row: LabelRow): Folate => folateIn(row, ((row.elementalAmount ?? 0) / largest) * amount)
  const totals = stated.filter(isInEquivalents).map(taken)
  const parts = stated.filter((row) => !isInEquivalents(row)).map(taken)
  if (!totals.length) return mostOf(parts)
  const { dfe, folicAcid } = mostOf(totals)
  return { dfe, folicAcid: sum(parts.map((part) => part.folicAcid)) || folicAcid }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function mostOf(rows: Folate[]): Folate {
  return {
    dfe: Math.max(...rows.map(({ dfe }) => dfe)),
    folicAcid: Math.max(...rows.map(({ folicAcid }) => folicAcid)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function folateIn(row: LabelRow, amount: number): Folate {
  if (!FOLIC.test(wordsOf(row))) return { dfe: amount, folicAcid: 0 }
  // "680 µg DFE" is already converted
  return isInEquivalents(row)
    ? { dfe: amount, folicAcid: amount / FOLIC_ACID_FACTOR }
    : { dfe: amount * FOLIC_ACID_FACTOR, folicAcid: amount }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isInEquivalents({ unit }: LabelRow): boolean {
  return FOLATE_EQUIVALENTS.test(unit ?? '')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a supplement's amount counts for against the need: folate in dietary folate equivalents, all else as it is.
export function towardsNeed(rows: LabelRow[], code: NutrientCode, amount: number): number {
  return code === 'vitamin_b9' ? folateOf(rows, amount).dfe : amount
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The part of a supplement's amount that counts towards the limit. Of niacin, both forms a label names side by side.
export function towardsLimit(rows: LabelRow[], code: NutrientCode, amount: number, scope: LimitScope): number {
  if (scope === 'folic_acid') return folateOf(rows, amount).folicAcid
  if (scope === 'retinol') return partOf(rowsOf(rows, code), amount, { is: RETINOL, not: CAROTENE })
  return code === 'vitamin_b3' ? Math.max(amount, sum(Object.values(niacinOf(rows, amount)))) : amount
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How much of an amount is in one form. A row under a total names the same vitamin again, so the rows never come to more
// than the amount. A row with both forms does not say how much is which, and is left out.
function partOf(stated: LabelRow[], amount: number, { is, not }: { is: RegExp; not: RegExp }): number {
  const largest = stated[0]?.elementalAmount
  if (!largest) return 0
  const servings = amount / largest
  const named = stated.filter((row) => is.test(wordsOf(row)) && !not.test(wordsOf(row)))
  return Math.min(amount, sum(named.map((row) => (row.elementalAmount ?? 0) * servings)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The two forms have limits a hundredfold apart. "Niacin" alone names neither.
export function niacinOf(rows: LabelRow[], amount: number): Record<NiacinForm, number> {
  const stated = rowsOf(rows, 'vitamin_b3')
  return {
    nicotinamide: partOf(stated, amount, { is: NICOTINAMIDE, not: NICOTINIC_ACID }),
    nicotinic_acid: partOf(stated, amount, { is: NICOTINIC_ACID, not: NICOTINAMIDE }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The rows of a nutrient, the largest first: the amount of an intake was read from that one.
function rowsOf(rows: LabelRow[], code: NutrientCode): LabelRow[] {
  const amountOf = (row: LabelRow): number => row.elementalAmount ?? 0
  return rows
    .filter((row) => row.nutrientCode === code && row.elementalAmount !== null)
    .sort((a, b) => amountOf(b) - amountOf(a))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wordsOf(row: LabelRow | undefined): string {
  return `${row?.name ?? ''} ${row?.form ?? ''}`
}
