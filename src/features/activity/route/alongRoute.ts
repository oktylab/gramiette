import { mean } from '@/domain/numbers'
import type { Profile } from '@/rules/activity/profile'
import type { GraphLine } from './graphLine'
import type { T } from '@/i18n'
import type { WayText } from '@/page/format/wayText'

// Flatter ground than this many metres is drawn flat, or a pavement would look like the Alps.
const LEAST_HILL_M = 25

interface Gone {
  metres: number
  seconds: number
  t: T
  way: WayText
}

// The hill somebody went over, and how fast.
export function alongRoute({ metres, seconds, t, way }: Gone, { along: xs, heights, speeds }: Profile): GraphLine[] {
  const speed = (kmh: number): string => `${way.speed(kmh)} ${way.speedUnit}`
  const average = seconds ? (metres / seconds) * 3.6 : mean(speeds)
  const lines: GraphLine[] = [
    {
      key: 'speed',
      name: t('act.speed'),
      values: speeds,
      xs,
      isFilled: true,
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
      least: LEAST_HILL_M,
      say: (i) => way.height(heights[i] ?? 0),
      sayAll: t('act.graph.from', { from: lowest, to: highest }),
    },
    ...lines,
  ]
}
