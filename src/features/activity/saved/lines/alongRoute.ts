import { mean } from '@/domain/numbers'
import type { Profile } from '@/rules/activity/profile'
import type { GraphLine } from './graphLine'
import type { Look } from './look'

// The hill somebody went over, and how fast.
export function alongRoute({ item, t, way }: Look, { along: xs, heights, speeds }: Profile): GraphLine[] {
  const speed = (kmh: number): string => `${way.speed(kmh)} ${way.speedUnit}`
  const average = item.seconds ? ((item.distanceM ?? 0) / item.seconds) * 3.6 : mean(speeds)
  const lines: GraphLine[] = [
    {
      key: 'speed',
      name: t('act.speed'),
      values: speeds,
      xs,
      fromZero: true,
      say: (i) => speed(speeds[i] ?? 0),
      sayAll: t('act.graph.mean', { what: speed(average) }),
    },
  ]
  if (!heights) return lines
  const [lowest, highest] = [way.height(Math.min(...heights)), way.height(Math.max(...heights))]
  return [
    {
      key: 'height',
      name: t('act.graph.height'),
      values: heights,
      xs,
      isFilled: true,
      say: (i) => way.height(heights[i] ?? 0),
      sayAll: t('act.graph.from', { from: lowest, to: highest }),
    },
    ...lines,
  ]
}
