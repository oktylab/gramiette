import type { Correction, Fixes } from '@/domain/activity'
import { saidOf } from '@/rules/activity/saidOf'

// The numbers of the places where somebody put the line, and that nothing they said later lies over.
export function putDots(fixes: Fixes, corrections: Correction[]): number[] {
  const { is, stands } = saidOf(fixes, corrections)
  return [...stands.keys()].filter((id) => is[id] === 'straight')
}
