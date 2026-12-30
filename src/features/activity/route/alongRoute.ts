import type { Levels } from '@/features/activity/map/line/levelsOf'
import type { T } from '@/i18n'
import type { WayText } from '@/page/format/wayText'
import type { Profile } from '@/rules/activity/profile'
import type { GraphLine } from './graphLine'

// Flatter ground than this many metres is drawn flat, or a pavement would look like the Alps.
const LEAST_HILL_M = 25

interface Gone {
  metres: number
  seconds: number
  profile: Profile
  levels: Levels
  t: T
  way: WayText
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How fast somebody was along the way.
export function speedAlong({ metres, seconds, profile, levels, t, way }: Gone): GraphLine {
  const { along: xs, speeds: values } = profile
  const speed = (kmh: number): string => `${way.speed(kmh)} ${way.speedUnit}`
  return {
    xs,
    hill: { values, least: 0, fromZero: true, ends: levels.ends },
    say: (i) => speed(values[i] ?? 0),
    sayAll: t('act.graph.mean', { what: speed(seconds ? (metres / seconds) * 3.6 : 0) }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The hill somebody went over.
export function heightAlong({ profile, levels, t, way }: Omit<Gone, 'metres' | 'seconds'>): GraphLine {
  const { along: xs, heights } = profile
  const values = heights ?? []
  const [lowest, highest] = [way.height(Math.min(...values)), way.height(Math.max(...values))]
  return {
    xs,
    hill: { values, least: LEAST_HILL_M, fromZero: false, ends: levels.ends },
    say: (i) => way.height(values[i] ?? 0),
    sayAll: lowest === highest ? lowest : t('act.graph.from', { from: lowest, to: highest }),
  }
}
