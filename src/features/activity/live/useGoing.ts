import { activities, type GoingActivity } from '@/contracts/activities'
import type { ActivityClock } from '@/domain/activity'
import { ask, invalidate } from '@/page/api/ask'
import { useAtOnce } from '@/page/api/useAtOnce'
import { haptic } from '@/page/native/haptics'
import { recorder } from '@/page/recording/Recorder'
import { stopped } from '@/rules/activity/clock'
import { useDiscard } from './useDiscard'
import { useFinish } from './useFinish'
import { useNotice } from './useNotice'

export interface Going {
  item: GoingActivity
  isPaused: boolean
  isFinishing: boolean
  pause: () => void
  resume: () => void
  finish: () => void
  discard: () => void
}

export function useGoing(stored: GoingActivity): Going {
  const [item, tap] = useAtOnce(stored)
  const notice = useNotice()
  const { finish, isFinishing } = useFinish(item)
  const discard = useDiscard(item)

  function turn(clock: ActivityClock): void {
    tap({ ...item, ...clock }, 'clock', async () => {
      await ask(activities.clock, { params: { id: item.id }, body: clock })
      invalidate(activities)
    })
  }

  return {
    item,
    isPaused: item.goingSince === null,
    isFinishing,
    pause: () => {
      haptic('off')
      turn(stopped(item, new Date()))
      void recorder.pause()
    },
    resume: () => {
      haptic('on')
      turn({ seconds: item.seconds, goingSince: new Date().toISOString() })
      void recorder.start({ ...item, notice })
    },
    finish,
    discard,
  }
}
