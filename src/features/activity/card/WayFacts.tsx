import { KMH } from '@/domain/units'
import type { ReactElement } from 'react'
import { useWay } from '@/components/activity/useWay'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { type Fact, Facts } from './Facts'

const LEAST_PACE_M = 40

interface WayFactsProps {
  gone: Gone
  more?: string | undefined
  isLive?: boolean
  isQuiet?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WayFacts({ gone, more, ...looks }: WayFactsProps): ReactElement {
  const { far, time, burned, climb, fast } = useFacts()(gone)
  return <Facts facts={[{ ...far, more }, time, burned, climb, fast]} {...looks} />
}

interface Gone {
  kind: ActivityKind
  metres: number
  seconds: number
  climbM: number | null
  kcal: number | null
}

interface GoneFacts {
  far: Fact
  time: Fact
  burned: Fact | null
  fast: Fact | null
  climb: Fact | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useFacts(): (gone: Gone) => GoneFacts {
  const { t, fmt } = useApp()
  const way = useWay()
  return ({ kind, metres, seconds, climbM, kcal }) => {
    const isKnown = metres > LEAST_PACE_M && seconds > 0
    const fast =
      kind === 'bike'
        ? { name: t('act.line.speed'), value: way.speed((metres / seconds) * KMH), unit: way.speedUnit }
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
