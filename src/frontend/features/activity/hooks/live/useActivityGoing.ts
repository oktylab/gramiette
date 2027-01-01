import { useMutation } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useActivityDiscard } from './useActivityDiscard'
import { useActivityFinish } from './useActivityFinish'
import { useActivityNotice } from './useActivityNotice'
import { drawnLive, type ActivityGoingWay } from '@/frontend/features/activity/utils/view/activityDrawnLive'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useActivityMotion } from '@/frontend/hooks/activity/useActivityMotion'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { recorder } from '@/frontend/services/recorder/Recorder'
import { stopped } from '@/frontend/utils/activity/activityClock'
import type { GoingActivity } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Going {
  going: ActivityGoingWay
  canFinish: boolean
  isFinishing: boolean
  finish: () => void
  discard: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityGoing(item: GoingActivity): Going {
  const { t } = useApp()
  const { mutate: turn } = useMutation(activityMutations.clock(item.id))
  const notice = useActivityNotice()
  const { finish, isFinishing } = useActivityFinish(item)
  const discard = useActivityDiscard(item)
  const { motion, live, path, ...heard } = useActivityMotion(item)
  const { id, date, startedAt, seconds, goingSince } = item
  const isPaused = goingSince === null
  const { acc } = live
  const drawn = useMemo(() => drawnLive(path, { motion, acc }), [path, motion, acc])

  function pause(): void {
    phoneHaptics.feel('off')
    turn(stopped(item, new Date()))
    void recorder.pause()
  }
  function resume(): void {
    phoneHaptics.feel('on')
    turn({ seconds, goingSince: new Date().toISOString() })
    void recorder.start({ ...item, notice }).catch(() => noticeToasts.show(t('common.error'), { bad: true }))
  }

  return {
    going: { id, motion, live, date, startedAt, path, ...heard, isPaused, pause, resume, ...drawn },
    canFinish: live.canFinish,
    isFinishing,
    finish,
    discard,
  }
}
