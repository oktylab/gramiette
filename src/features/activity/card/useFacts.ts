import { useWay } from '@/components/activity'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import type { Fact } from './Figures'
import { LEAST_PACE_M } from './useFacts.const'

interface Gone {
  kind: ActivityKind
  metres: number
  seconds: number
  climbM: number | null
  /** null as long as no weight is known */
  kcal: number | null
}

// What a way took, how fast it was, and how high it went. Riders think in speed, and everybody on foot in pace.
export function useFacts(): (gone: Gone) => Fact[] {
  const { t, fmt } = useApp()
  const way = useWay()
  return ({ kind, metres, seconds, climbM, kcal }) => {
    const isKnown = metres > LEAST_PACE_M && seconds > 0
    const fast =
      kind === 'cycle'
        ? { name: way.speedUnit, value: way.speed(isKnown ? (metres / seconds) * 3.6 : 0) }
        : { name: t('act.pace', { unit: way.unit }), value: clockText(isKnown ? (seconds / metres) * way.unitM : 0) }
    return [
      ...(kcal === null ? [] : [{ name: fmt.energyUnit, value: fmt.energyNum(kcal) }]),
      fast,
      { name: t('act.climbed'), value: way.height(climbM ?? 0) },
    ]
  }
}
