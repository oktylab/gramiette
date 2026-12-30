import { activities, type GoingActivity } from '@/contracts/activities'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { toast, toasts } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { setQuery } from '@/page/gestures/pages/address'
import { haptic } from '@/page/native/haptics'
import { recorder } from '@/page/recording/Recorder'
import { useNotice } from './useNotice'

interface Finish {
  finish: () => void
  isFinishing: boolean
}

// What was gone is saved and shown at once, with a way back into it. Nothing is kept of somebody who never moved.
export function useFinish(item: GoingActivity): Finish {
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
