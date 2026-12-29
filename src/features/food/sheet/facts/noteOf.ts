import type { SheetFood } from '@/components/food'

type Note = 'food.note.none' | 'food.note.implausible' | 'food.note.energy'

// What may be wrong with its numbers, at most one thing.
export function noteOf({ basis, qualityFlags = [] }: SheetFood): Note | null {
  if (Object.keys(basis.nutrients).length === 0) return 'food.note.none'
  if (qualityFlags.includes('implausible')) return 'food.note.implausible'
  return qualityFlags.includes('energy_inconsistent') ? 'food.note.energy' : null
}
