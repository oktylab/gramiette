import type { MacroTargets } from '@/domain/targets'
import { MAIN_TARGETS, MORE_TARGETS } from './numbers/targetFields'

export function isSamePlan(numbers: MacroTargets, current: MacroTargets | null): boolean {
  return [...MAIN_TARGETS, ...MORE_TARGETS].every((field) => numbers[field] === current?.[field])
}
