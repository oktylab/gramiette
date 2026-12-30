import { z } from 'zod'
import file from '@/data/reference/reference-values.json'
import { hundredths } from '@/domain/numbers'
import { type DriCode, isDriCode, KCAL_PER_G, type NutrientCode } from '@/domain/nutrients'
import type { LifeStage } from '@/domain/person'
import { type LimitKind, REFERENCE_SYSTEMS, type ReferenceBasis, type ReferenceSystem } from '@/domain/references'
import { KJ_PER_KCAL } from '@/domain/units'
import { type Facts, referencePerson, type ReferencePerson, REFERENCES, type Row, type Table } from './referenceData'

const DEFAULT_SYSTEM = z.enum(REFERENCE_SYSTEMS).parse(file.defaults.system)

const LABEL_KCAL = file.defaults.energyKcal

export interface Standard {
  person: ReferencePerson
  system: ReferenceSystem
  chosen: Partial<Record<NutrientCode, number>>
}

interface Chosen {
  nutrientSystem: ReferenceSystem
  nutrientRefs: Standard['chosen']
}

interface OwnReference {
  table: Reference
  own: boolean
  reference: Reference
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function standardOf({ settings, ...facts }: Facts & { settings: Chosen }, year?: number): Standard {
  return { person: referencePerson(facts, year), system: settings.nutrientSystem, chosen: settings.nutrientRefs }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ownReference(code: NutrientCode, { person, system, chosen }: Standard): OwnReference | null {
  const table = referenceFor(code, person, system)
  if (!table) return null
  const value = chosen[code]
  if (!value) return { table, own: false, reference: table }
  const ar = table.ar === null ? null : Math.min(table.ar, value)
  return { table, own: true, reference: { ...table, value, ar } }
}

export interface Reference {
  value: number
  ul: number | null
  limit: boolean
  basis: ReferenceBasis | null
  ar: number | null
  ulKind: LimitKind
  system: ReferenceSystem
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function referenceFor(
  code: NutrientCode,
  person: ReferencePerson,
  wanted: ReferenceSystem = DEFAULT_SYSTEM,
): Reference | null {
  if (!isDriCode(code)) return null
  const { table, system } = tableOf(code, wanted)
  const base = { ulKind: table.ulKind, system }
  if (REFERENCES[code].kind === 'limit') {
    const limit = limitFor(table, person)
    return limit && { ...base, ...limit, limit: true, ar: null, ul: null }
  }
  const row = rowFor(table, person)
  return row && { ...base, value: row.value, basis: row.basis, limit: false, ar: row.ar, ul: row.ul }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tableOf(code: DriCode, wanted: ReferenceSystem): { table: Table; system: ReferenceSystem } {
  const table = REFERENCES[code][wanted]
  return table ? { table, system: wanted } : { table: REFERENCES[code].efsa, system: 'efsa' }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stageOf(stage: LifeStage | null | undefined): 'pregnancy' | 'lactation' | null {
  if (stage?.startsWith('pregnant')) return 'pregnancy'
  return stage?.startsWith('lactating') ? 'lactation' : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function limitFor(table: Table, person: ReferencePerson): Pick<Reference, 'value' | 'basis'> | null {
  const limit = at(table.limit, person.age)
  if (!limit) return null
  const byAge = 'perKg' in limit ? limit.perKg * weightOf(table, person) : limit.value
  const stage = stageOf(person.lifeStage)
  const byStage = stage && !table.male ? at(table[stage], person.age)?.value : undefined
  return { value: Math.round(Math.min(byAge, byStage ?? Infinity)), basis: limit.basis }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
