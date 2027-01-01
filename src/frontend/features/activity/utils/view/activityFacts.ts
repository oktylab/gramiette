import { activityClockText } from '@/frontend/features/activity/utils/view/activityClockText'
import { durationText } from '@/frontend/utils/activity/activityText'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import type { FormatWayText } from '@/frontend/utils/format/formatWayText'
import { KMH } from '@/shared/config/system/units'
import type { ActivityKind } from '@/shared/enums/activity'
import type { T } from '@/shared/i18n/language/translator'
import type { ActivityLine } from '@/shared/schemas/activity/activities'
import { sum } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityFact {
  name: string
  value: string
  unit?: string
  more?: string | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityGone {
  kind: ActivityKind
  metres: number
  seconds: number
  secondsPerM: number
  climbM: number | null
  kcal: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Said {
  t: T
  fmt: Pick<FormatFmt, 'energyNum' | 'energyUnit'>
  way: FormatWayText
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayFacts(gone: ActivityGone, { t, fmt, way }: Said, more?: string): (ActivityFact | null)[] {
  const { kind, metres, seconds, secondsPerM, climbM, kcal } = gone
  const isKnown = metres > 40 && secondsPerM > 0
  const fast =
    kind === 'bike'
      ? { name: t('activity.line.speed'), value: way.speed(KMH / secondsPerM), unit: way.speedUnit }
      : {
          name: t('activity.fact.pace'),
          value: activityClockText(secondsPerM * way.unitM),
          unit: `/${way.unit}`,
        }
  return [
    { name: t('activity.fact.far'), ...way.far(metres), more },
    { name: t('activity.fact.time'), value: activityClockText(seconds) },
    kcal === null ? null : burned(kcal, { t, fmt }),
    climbM === null ? null : { name: t('activity.fact.climb'), value: way.height(climbM) },
    isKnown ? fast : null,
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weekFacts(items: ActivityLine[], { t, fmt, way }: Said): ActivityFact[] {
  const all = (of: (item: ActivityLine) => number | null): number => sum(items.map((item) => of(item) ?? 0))
  const seconds = all((item) => item.seconds)
  return [
    { name: t('activity.fact.far'), ...way.far(all(({ distanceM }) => distanceM)) },
    { name: t('activity.fact.time'), value: durationText(seconds, t) },
    burned(
      all(({ kcal }) => kcal),
      { t, fmt },
    ),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const burned = (kcal: number, { t, fmt }: Pick<Said, 't' | 'fmt'>): ActivityFact => ({
  name: t('activity.fact.burned'),
  value: fmt.energyNum(kcal),
  unit: fmt.energyUnit,
})
