import type { MacroTargets, TargetSource } from '@/domain/targets'
import type { DECISIONS } from '@/domain/energy'

export interface StoredTarget {
  effectiveFrom: string
  targets: MacroTargets
  source: TargetSource
}

export interface Answered {
  date: string
  status: (typeof DECISIONS)[number]
  proposed: MacroTargets
}

const FOOD = ['energy', 'protein', 'carbohydrate', 'fat'] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whether the person typed it, and not the app worked it out. In an older database the goal page and an edited check-in left
// no sign of that, so the numbers decide: what the app proposed once, or plans now, is the app's.
export function isOwnTarget(target: StoredTarget, checkIns: Answered[], planned: MacroTargets): boolean {
  const { targets, source, effectiveFrom } = target
  const isEdited = checkIns.some(({ date, status }) => date === effectiveFrom && status === 'edited')
  if (source !== 'manual' && !(source === 'checkin' && isEdited)) return false
  return ![planned, ...checkIns.map(({ proposed }) => proposed)].some((known) => isSameFood(targets, known))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The calories and the three that make them: fibre, salt and water beside them are always the person's to change.
export function isSameFood(one: MacroTargets, other: MacroTargets): boolean {
  return FOOD.every((key) => one[key] === other[key])
}
