import { useMutation } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useActivityDiscard } from './useActivityDiscard'
import { useActivityFinish } from './useActivityFinish'
import { useActivityNotice } from './useActivityNotice'
import { drawnLive, type ActivityGoingWay } from '@/frontend/features/activity/utils/view/activityDrawnLive'
import { useActivityMotion } from '@/frontend/hooks/activity/useActivityMotion'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { recorder } from '@/frontend/services/recorder/Recorder'
import { stopped } from '@/frontend/utils/activity/activityClock'
import type { GoingActivity } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Going {
  going: ActivityGoingWay
  isFinishing: boolean
  finish: () => void
  discard: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityGoing(item: GoingActivity): Going {
  const { mutate: turn } = useMutation(activityMutations.clock(item.id))
  const notice = useActivityNotice()
  const { finish, isFinishing } = useActivityFinish(item)
  const discard = useActivityDiscard(item)
  const { motion, live, fixes, way } = useActivityMotion(item)
  const { date, seconds, goingSince } = item
  const isPaused = goingSince === null
  const drawn = useMemo(() => drawnLive(fixes, way, isPaused), [fixes, way, isPaused])

  function pause(): void {
    phoneHaptics.feel('off')
    turn(stopped(item, new Date()))
    void recorder.pause()
  }
  function resume(): void {
    phoneHaptics.feel('on')
    turn({ seconds, goingSince: new Date().toISOString() })
    void recorder.start({ ...item, notice })
  }

  return {
    going: { motion, live, kind: way.kind ?? 'foot', date, isPaused, pause, resume, ...drawn },
    isFinishing,
    finish,
    discard,
  }
}
