import type { DetailOf, MillLeg } from '@/domain/activity'
import { clockText } from '@/page/format/clockText'
import type { GraphLine } from '@/features/activity/route/graphLine'
import type { Look } from './look'

// Speed and slope as steps, each as long as it was set.
export function alongMill({ item, t, fmt, way }: Look, { legs }: DetailOf<'mill'>): GraphLine[] {
  const { seconds } = item
  const xs = legs.flatMap((leg, i) => [leg.at, Math.min(seconds, legs[i + 1]?.at ?? seconds)])
  const line = (key: 'kmh' | 'slope', name: string, say: (value: number) => string): GraphLine => {
    const values = legs.flatMap((leg: MillLeg) => [leg[key], leg[key]])
    return {
      key,
      name,
      values,
      xs,
      isFilled: true,
      fromZero: true,
      say: (i) => t('act.graph.at', { what: say(values[i] ?? 0), when: clockText(xs[i] ?? 0) }),
      sayAll: t('act.graph.most', { what: say(Math.max(...values)) }),
    }
  }
  const speed = line('kmh', t('act.speed'), (kmh) => `${way.speed(kmh)} ${way.speedUnit}`)
  const slope = line('slope', t('act.slope'), (percent) => `${fmt.num(percent, 1)} %`)
  // the picture shows the speed already
  return legs.some((leg) => leg.slope) ? [slope, speed] : [speed]
}
