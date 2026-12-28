import { addDays } from '@/domain/days'
import type { MacroTargets, TargetSource } from '@/domain/targets'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `history` is sorted, oldest first. Days before the first targets use those, so what was logged before still has something
// to be measured against.
export function targetRowOn<Row extends { effectiveFrom: string }>(history: Row[], date: string): Row | null {
  return history.findLast(({ effectiveFrom }) => effectiveFrom <= date) ?? history[0] ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function targetsOn(
  history: { effectiveFrom: string; targets: MacroTargets }[],
  date: string,
): MacroTargets | null {
  return targetRowOn(history, date)?.targets ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The stretch at maintenance that holds on this day: its targets start on `from`, and the old ones are back on the day after
// `until`.
export function breakAt(
  history: { effectiveFrom: string; source: TargetSource }[],
  today: string,
): { from: string; until: string } | null {
  const index = history.findLastIndex(({ effectiveFrom }) => effectiveFrom <= today)
  const now = history[index]
  const next = history[index + 1]
  if (now?.source !== 'break' || !next) return null
  return { from: now.effectiveFrom, until: addDays(next.effectiveFrom, -1) }
}
