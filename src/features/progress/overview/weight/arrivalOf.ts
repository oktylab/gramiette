import { wayAhead } from '@/features/progress/wayAhead'
import type { WeightFacts } from './weightChart'
import { heldKg } from './weightDrawing'

// A weight that is held has been reached already.
export function arrivalOf({ energy, goal }: WeightFacts): string | null {
  if (!energy || !goal?.targetKg || heldKg(goal)) return null
  return wayAhead(energy.forecast).date
}
