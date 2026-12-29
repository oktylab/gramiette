import { activities, type Activity, type ActivityLine } from '@/contracts/activities'
import { type ActivityDetail, isRoute } from '@/domain/activity'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { toast, toasts } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { setQuery } from '@/page/gestures/pages/address'
import { haptic } from '@/page/native/haptics'
import { recorder } from '@/page/recording/Recorder'
import { orHere } from './orHere'
import { useNotice } from './useNotice'

export interface Finish {
  finish: (detail?: ActivityDetail) => void
  isFinishing: boolean
}

// Whatever was done is saved and shown at once, with a way back into it.
export function useFinish(item: ActivityLine): Finish {
  const { t } = useApp()
  const { saving, save } = useSave()
  const noticeOf = useNotice()
  const { id, kind } = item

  function goOn(done: Activity): void {
    toasts.remove()
    void save(async () => {
      await ask(activities.reopen, { params: { id }, body: { at: new Date().toISOString() } })
      if (isRoute(kind)) await recorder.start({ ...done, notice: noticeOf(kind) })
      invalidate(activities)
      setQuery({ id: null })
    })
  }

  async function keep(detail?: ActivityDetail): Promise<void> {
    if (detail) await ask(activities.change, { params: { id }, body: { detail } })
    const fixes = isRoute(kind) ? orHere(await recorder.read(id)) : undefined
    const at = new Date().toISOString()
    const { item: done } = await ask(activities.finish, { params: { id }, body: { at, fixes } })
    if (fixes) await recorder.stop()
    haptic('done')
    setQuery({ id })
    toast(t('act.saved'), { action: { label: t('act.goOn'), icon: 'undo', run: () => goOn(done) } })
    invalidate(activities)
  }

  return { finish: (detail) => void save(() => keep(detail)), isFinishing: saving }
}
