import { useSeconds } from '@/components/activity'
import { activities, type ActivityChange, type ActivityLine } from '@/contracts/activities'
import { type ActivityDetail, isRoute } from '@/domain/activity'
import { ask, invalidate } from '@/page/api/ask'
import { useAtOnce } from '@/page/api/useAtOnce'
import { haptic } from '@/page/native/haptics'
import { recorder } from '@/page/recording/Recorder'
import { stopped } from '@/rules/activity/clock'
import { type Finish, useFinish } from './useFinish'
import { useNotice } from './useNotice'

export interface Going extends Pick<Finish, 'discard' | 'isFinishing' | 'unsaved'> {
  item: ActivityLine
  /** on the clock now */
  seconds: number
  isPaused: boolean
  /** at once, and stored behind that */
  save: (detail: ActivityDetail) => void
  pause: () => void
  resume: () => void
  /** with what was not saved yet */
  finish: (detail?: ActivityDetail) => void
}

export function useGoing(stored: ActivityLine): Going {
  const [item, tap] = useAtOnce(stored)
  const seconds = useSeconds(item)
  const noticeOf = useNotice()
  const { finish, discard, forgive, isFinishing, unsaved } = useFinish(item)
  const { id, kind } = item

  function change(part: Pick<ActivityChange, 'detail' | 'seconds' | 'goingSince'>, thing: string): void {
    tap({ ...item, ...part }, thing, async () => {
      await ask(activities.change, { params: { id }, body: part })
      invalidate(activities)
    })
  }

  return {
    item,
    seconds,
    isPaused: item.goingSince === null,
    save: (detail) => change({ detail }, 'detail'),
    pause: () => {
      haptic('off')
      change(stopped(item, new Date()), 'clock')
      if (isRoute(kind)) void recorder.pause()
    },
    resume: () => {
      haptic('on')
      forgive()
      change({ goingSince: new Date().toISOString() }, 'clock')
      if (isRoute(kind)) void recorder.start({ ...item, notice: noticeOf(kind) })
    },
    // the last set may still be on its way to the database
    finish: (detail = item.detail) => finish(isRoute(kind) ? undefined : detail),
    discard,
    isFinishing,
    unsaved,
  }
}
