import type { Correction, Fixes } from '@/domain/activity'
import { partsOf } from '@/rules/activity/partsOf'
import { wayOf } from '@/rules/activity/wayOf'

// Whether there is still a way after all that. Of parts removed one by one the places between two of them stay, and are none.
export function isLeft(fixes: Fixes, corrections: Correction[]): boolean {
  const way = wayOf(fixes, corrections)
  return !!way.track && partsOf(fixes, way, corrections).some(({ is }) => is !== 'break')
}
