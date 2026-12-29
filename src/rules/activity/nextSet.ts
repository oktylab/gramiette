import { FIRST_VALUES } from '@/config/activity'
import type { GymSet } from '@/domain/activity'

// What the next set is filled in with: the same set of the last time, and after more sets than then the one just done.
export function nextSet(done: GymSet[], before: GymSet[]): GymSet {
  return before[done.length] ?? done.at(-1) ?? before.at(-1) ?? FIRST_VALUES.set
}
