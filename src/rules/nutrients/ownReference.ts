import type { NutrientCode } from '@/domain/nutrients'
import type { ReferenceSystem } from '@/domain/references'
import { type Reference, referenceFor } from './reference'
import { type Facts, type ReferencePerson, referencePerson } from './referencePerson'

export interface Standard {
  person: ReferencePerson
  system: ReferenceSystem
  /** the numbers this person chose for themselves; they win over either table */
  chosen: Partial<Record<NutrientCode, number>>
}

interface Chosen {
  nutrientSystem: ReferenceSystem
  nutrientRefs: Standard['chosen']
}

export interface OwnReference {
  /** what the table says for this person */
  table: Reference
  own: boolean
  reference: Reference
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a profile says by itself. The weight and the energy burned come from the diary, for whoever can ask it.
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
  // someone told to aim lower than the average requirement is not short at their own target
  const ar = table.ar === null ? null : Math.min(table.ar, value)
  return { table, own: true, reference: { ...table, value, ar } }
}
