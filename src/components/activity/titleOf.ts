import type { ActivityLine } from '@/contracts/activities'
import type { T } from '@/i18n'

const PARTS = [
  { until: 5, part: 'night' },
  { until: 12, part: 'morning' },
  { until: 18, part: 'afternoon' },
  { until: 22, part: 'evening' },
  { until: 24, part: 'night' },
] as const

// What it was and when: "Evening walk".
export function titleOf({ kind, startedAt }: Pick<ActivityLine, 'kind' | 'startedAt'>, t: T): string {
  const what = t(`act.kind.${kind}`)
  const hour = new Date(startedAt).getHours()
  const { part } = PARTS.find(({ until }) => hour < until) ?? PARTS[0]
  // "Evening walk" and "Marche du soir": the capital stands at the start of either
  const title = t(`act.at.${part}`, { what: what.toLowerCase() })
  return title.charAt(0).toUpperCase() + title.slice(1)
}
