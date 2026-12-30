import type { ActivityLine } from '@/contracts/activities'
import type { T } from '@/i18n'
import { BY_SPEED } from '@/config/activity'

const KMH = 3.6

const PARTS = [
  { until: 5, part: 'night' },
  { until: 12, part: 'morning' },
  { until: 18, part: 'afternoon' },
  { until: 22, part: 'evening' },
  { until: 24, part: 'night' },
] as const

type Gone = Pick<ActivityLine, 'kind' | 'startedAt' | 'distanceM' | 'seconds'>

// What people call it and when: "Evening walk". On foot the pace of the whole way tells which word, each time it is shown:
// saved is only that it was on foot.
export function titleOf({ kind, startedAt, distanceM, seconds }: Gone, t: T): string {
  const isFast = distanceM * KMH >= seconds * BY_SPEED.walksBelow
  const onFoot = isFast ? 'run' : 'walk'
  const what = t(`act.name.${kind === 'bike' ? 'ride' : onFoot}`)
  const hour = new Date(startedAt).getHours()
  const { part } = PARTS.find(({ until }) => hour < until) ?? PARTS[0]
  // "Evening walk" and "Marche du soir": the capital stands at the start of either
  const title = t(`act.at.${part}`, { what: what.toLowerCase() })
  return title.charAt(0).toUpperCase() + title.slice(1)
}
