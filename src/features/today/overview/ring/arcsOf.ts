import { MACRO_CODES } from '@/domain/macros'
import { sum } from '@/domain/numbers'
import type { MacroTargets } from '@/domain/targets'
import type { Eaten } from '@/features/today/overview/eaten'
import type { Arc } from './arc'
import { roomsOf } from './roomsOf'
import { stackOf } from './stackOf'
import { unexplained } from './unexplained'

// What the ring of a day is made of, its grounds before what lies on them.
export function arcsOf(eaten: Eaten | null, targets: MacroTargets | null): Arc[] {
  const of = (code: (typeof MACRO_CODES)[number]): number => eaten?.totals[code] ?? 0
  const other = eaten ? unexplained(eaten) : 0
  const goals = MACRO_CODES.flatMap((code) => targets?.[code] ?? [])
  if (goals.length < MACRO_CODES.length || sum(goals) === 0)
    return stackOf(
      { protein: of('protein'), carbohydrate: of('carbohydrate'), fat: of('fat') },
      other,
      targets?.energy ?? 0,
    )
  return roomsOf(
    MACRO_CODES.map((code) => ({ code, eaten: of(code), goal: targets?.[code] ?? 0 })).filter(({ goal }) => goal > 0),
    other,
  )
}
