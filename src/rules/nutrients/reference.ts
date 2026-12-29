import { KCAL_PER_G } from '@/domain/macros'
import { hundredths } from '@/domain/numbers'
import { type DriCode, isDriCode, type NutrientCode } from '@/domain/nutrients'
import type { LifeStage } from '@/domain/person'
import type { LimitKind, LimitScope, ReferenceBasis, ReferenceSystem } from '@/domain/references'
import { KJ_PER_KCAL } from '@/domain/units'
import { DEFAULT_SYSTEM, LABEL_KCAL, REFERENCES, type Row, type Table } from './referenceData'
import type { ReferencePerson } from './referencePerson'

// For healthy people: a point to measure a report by, not medical advice and not a prescription.
export interface Reference {
  value: number
  /** null = none is set, which is not "safe at any dose" */
  ul: number | null
  /** the value is a ceiling, not a goal */
  limit: boolean
  basis: ReferenceBasis | null
  /** the average requirement, the only number that can show a shortage; null = not known */
  ar: number | null
  ulScope: LimitScope
  ulKind: LimitKind
  system: ReferenceSystem
}

const SCOPE = { total: 'total', added: 'supplements', added_folic_acid: 'folic_acid', retinol: 'retinol' } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function referenceFor(
  code: NutrientCode,
  person: ReferencePerson,
  wanted: ReferenceSystem = DEFAULT_SYSTEM,
): Reference | null {
  if (!isDriCode(code)) return null
  const { table, system } = tableOf(code, wanted)
  const base = { ulScope: SCOPE[table.ulScope], ulKind: table.ulKind, system }
  if (REFERENCES[code].kind === 'limit') {
    const limit = limitFor(table, person)
    return limit && { ...base, ...limit, limit: true, ar: null, ul: null }
  }
  const row = rowFor(table, person)
  return row && { ...base, value: row.value, basis: row.basis, limit: false, ar: row.ar, ul: row.ul }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Caffeine has a value from EFSA only, whatever the person chose.
export function tableOf(code: DriCode, wanted: ReferenceSystem): { table: Table; system: ReferenceSystem } {
  const table = REFERENCES[code][wanted]
  return table ? { table, system: wanted } : { table: REFERENCES[code].efsa, system: 'efsa' }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stageOf(stage: LifeStage | null | undefined): 'pregnancy' | 'lactation' | null {
  if (stage?.startsWith('pregnant')) return 'pregnancy'
  return stage?.startsWith('lactating') ? 'lactation' : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The life stage decides before sex does, and "other" is between the two.
function rowFor(table: Table, person: ReferencePerson): Omit<Row, 'from'> | null {
  if (table.formula) return byEnergy(table.formula, person.energyKcal ?? LABEL_KCAL)
  const stage = stageOf(person.lifeStage)
  if (stage) return at(table[stage], person.age)
  if (person.sex !== 'other') return at(table[person.sex], person.age)
  const male = at(table.male, person.age)
  const female = at(table.female, person.age)
  if (!male || !female) return null
  return {
    basis: male.basis,
    value: (male.value + female.value) / 2,
    ar: male.ar === null || female.ar === null ? null : (male.ar + female.ar) / 2,
    ul: lower(male.ul, female.ul),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Per MJ, or a share of the energy in grams of fat.
function byEnergy(formula: NonNullable<Table['formula']>, kcal: number): Omit<Row, 'from'> {
  const units = formula.per === 'MJ' ? (kcal * KJ_PER_KCAL) / 1000 : kcal / 100 / KCAL_PER_G.fat
  return {
    basis: formula.basis,
    value: hundredths(formula.value * units),
    ar: formula.ar === undefined ? null : hundredths(formula.ar * units),
    ul: null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A ceiling that is not a goal (sodium, caffeine). A teenager who is pregnant gets the lower of the two that hold for her.
function limitFor(table: Table, person: ReferencePerson): Pick<Reference, 'value' | 'basis'> | null {
  const limit = at(table.limit, person.age)
  if (!limit) return null
  const byAge = 'perKg' in limit ? limit.perKg * weightOf(table, person) : limit.value
  const stage = stageOf(person.lifeStage)
  // sodium has intake rows for the stages next to its limit; only caffeine's stages are limits
  const byStage = stage && !table.male ? at(table[stage], person.age)?.value : undefined
  return { value: Math.round(Math.min(byAge, byStage ?? Infinity)), basis: limit.basis }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The file has a weight for every age whose limit is per kg.
function weightOf(table: Table, person: ReferencePerson): number {
  return person.weightKg ?? at(table.referenceKg, person.age)?.value ?? NaN
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function at<T extends { from: number }>(rows: T[] | undefined, age: number): T | null {
  return rows?.findLast((row) => row.from <= age) ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lower(a: number | null, b: number | null): number | null {
  if (a === null || b === null) return a ?? b
  return Math.min(a, b)
}
