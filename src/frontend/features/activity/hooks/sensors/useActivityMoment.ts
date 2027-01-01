import { useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore } from 'react'
import { useActivityRecorded } from './useActivityRecorded'
import { ACTIVITY_PLAY } from '@/frontend/features/activity/config/activitySensors'
import type {
  ActivityChartHand,
  ActivityCharted,
  ActivityChartMoment,
} from '@/frontend/features/activity/schemas/activityCharts'
import type { ActivitySensorsOf, ActivitySensorsShown } from '@/frontend/features/activity/schemas/activitySensors'
import { ActivityPast, type ActivityPastSeen } from '@/frontend/features/activity/services/ActivityPast'
import { ActivityPlayer } from '@/frontend/features/activity/services/ActivityPlayer'
import { type ActivityGraphSpan, graphSpan } from '@/frontend/features/activity/utils/graph/activityRouteBars'
import { activityCharted } from '@/frontend/features/activity/utils/sensors/activityCharted'
import { activityHeardPlaces } from '@/frontend/features/activity/utils/sensors/activityHeardPlaces'
import { activitySensed } from '@/frontend/features/activity/utils/sensors/activitySensed'
import { useApp } from '@/frontend/hooks/app/useApp'
import { intlLocale } from '@/shared/utils/locales'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityMomentShown {
  charts: ActivityCharted[]
  over: ActivityGraphSpan
  moment: ActivityChartMoment
  hand: ActivityChartHand
  player: ActivityPlayer | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityMoment(of: ActivitySensorsOf, onSeen: ActivitySensorsShown['onSeen']): ActivityMomentShown {
  const { began, way, end } = of
  const { user } = useApp()
  const recorded = useActivityRecorded(of)
  const { isGrowing } = recorded
  const { t } = recorded.fixes
  const track = way?.track
  const player = useMemo(() => new ActivityPlayer(), [])
  const past = useMemo(() => new ActivityPast(), [])
  const [drawn, setDrawn] = useState<ActivityPastSeen | null>(null)
  const { second, leaps, isGoing, isHeld } = useSyncExternalStore(player.subscribe, player.now, player.now)
  const over = useMemo(() => graphSpan(t, end), [t, end])
  const { from, span } = over

  const charts = useMemo(() => activityCharted(activitySensed(recorded, way), isGrowing), [recorded, way, isGrowing])
  const isBack = second !== null
  const at = second ?? end
  const then = isBack ? drawn : null
  const drawnAt = then?.second ?? end
  const clock = useMemo(() => new Intl.DateTimeFormat(intlLocale(user.locale), { timeStyle: 'medium' }), [user.locale])
  const time = isBack ? clock.format(began + second * 1000) : null
  const heard = useMemo(() => activityHeardPlaces(charts, drawnAt), [charts, drawnAt])
  const tell = useEffectEvent(onSeen)

  useEffect(() => player.goesFrom(from, end), [player, from, end])
  useEffect(() => {
    const rest = (): void => {
      if (document.hidden) player.pause()
    }
    document.addEventListener('visibilitychange', rest)
    return () => {
      document.removeEventListener('visibilitychange', rest)
      player.pause()
    }
  }, [player])
  useEffect(() => {
    const timer = setTimeout(() =>
      setDrawn(track && second !== null ? past.at(recorded, track, { second, leaps }) : null),
    )
    return () => clearTimeout(timer)
  }, [past, recorded, track, second, leaps])
  useEffect(() => {
    tell({ time, heard, again: then?.again ?? null, then: then?.then ?? null })
  }, [time, heard, then])
  useEffect(() => () => tell(null), [])

  const hand = {
    onHold: player.hold,
    onShare: (share: number) => player.goTo(share >= ACTIVITY_PLAY.endShare ? end : from + share * span),
    onStep: (by: number) => player.goTo(at + by * 10),
    onLeave: player.letGo,
  }
  return {
    charts,
    over,
    moment: { at, isBack, isGliding: isGoing && !isHeld },
    hand,
    player: isGrowing ? null : player,
  }
}
