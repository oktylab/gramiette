import { useWay } from '@/components/activity'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import type { Fact } from './Facts'
import { LEAST_PACE_M } from './useFacts.const'

export interface Gone {
  kind: ActivityKind
  metres: number
  seconds: number
  climbM: number | null
  /** null as long as no weight is known */
  kcal: number | null
}

interface GoneFacts {
  far: Fact
  time: Fact
  burned: Fact | null
  /** null for the first steps, which would swing it wildly */
  fast: Fact | null
  /** null when the phone never knew the height */
  climb: Fact | null
}

// What a way took, how fast it was, and how high it went. Riders think in speed, and everybody on foot in pace.
export function useFacts(): (gone: Gone) => GoneFacts {
  const { t, fmt } = useApp()
  const way = useWay()
  return ({ kind, metres, seconds, climbM, kcal }) => {
    const isKnown = metres > LEAST_PACE_M && seconds > 0
    const fast =
      kind === 'bike'
        ? { name: t('act.line.speed'), value: way.speed((metres / seconds) * 3.6), unit: way.speedUnit }
        : { name: t('act.fact.pace'), value: clockText((seconds / metres) * way.unitM), unit: `/${way.unit}` }
    return {
      far: { name: t('act.fact.far'), ...way.far(metres) },
      time: { name: t('act.fact.time'), value: clockText(seconds) },
      burned: kcal === null ? null : { name: t('act.fact.burned'), value: fmt.energyNum(kcal), unit: fmt.energyUnit },
      fast: isKnown ? fast : null,
      climb: climbM === null ? null : { name: t('act.fact.climb'), value: way.height(climbM) },
    }
  }
}
