import { activities, type GoingActivity } from '@/contracts/activities'
import type { ActivityClock } from '@/domain/activity'
import { setQuery } from '@/page/address/openPage'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { useAtOnce } from '@/page/api/useAtOnce'
import { useChange } from '@/page/api/useChange'
import { useSave } from '@/page/api/useSave'
import { toast, toasts } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/device'
import { recorder } from '@/page/recording/Recorder'
import { stopped } from '@/rules/activity/line/clock'
import { useNotice } from './useNotice'

interface Finish {
  finish: () => void
  isFinishing: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useDiscard(item: GoingActivity): () => void {
  const { t } = useApp()
  const change = useChange()
  return () =>
    void change({
      changed: activities,
      work: async () => {
        await ask(activities.remove, { params: { id: item.id } })
        await recorder.stop()
      },
      done: t('act.discarded'),
      icon: 'trash',
      undo: () => ask(activities.putBackGoing, { body: item }),
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useFinish(item: GoingActivity): Finish {
  const { t } = useApp()
  const { saving, save } = useSave()
  const notice = useNotice()
  const { id, seconds } = item

  function goOn(): void {
    toasts.remove()
    void save(async () => {
      const { item: again } = await ask(activities.reopen, {
        params: { id },
        body: { seconds, at: new Date().toISOString() },
      })
      await recorder.start({ ...again, notice })
      invalidate(activities)
      setQuery({ id: null })
    })
  }

  async function keep(): Promise<void> {
    const { fixes } = await recorder.read(id)
    const { item: done } = await ask(activities.finish, {
      params: { id },
      body: { at: new Date().toISOString(), fixes },
    })
    await recorder.stop()
    haptic('done')
    if (done) {
      setQuery({ id })
      toast(t('act.saved'), { action: { label: t('act.goOn'), run: goOn } })
    } else toast(t('act.nothing'))
    invalidate(activities)
  }

  return { finish: () => void save(keep), isFinishing: saving }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

export interface Going {
  item: GoingActivity
  isPaused: boolean
  isFinishing: boolean
  pause: () => void
  resume: () => void
  finish: () => void
  discard: () => void
}
