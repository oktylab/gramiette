import type { ProfileInput, User } from '@/contracts/profile'

const MOVES_NUMBERS = [
  'energyModel',
  'ownTargets',
  'weekdayKcal',
  'dayStartHour',
  'mealSlots',
  'nutrientRefs',
  'weekStart',
] as const satisfies readonly (keyof User['settings'])[]

export function movesNumbers({ settings = {}, ...facts }: ProfileInput): boolean {
  return Object.keys(facts).length > 0 || MOVES_NUMBERS.some((name) => name in settings)
}
