import { useState } from 'react'
import { activities, type Activity, type ActivityLine } from '@/contracts/activities'
import { type ActivityDetail, isRoute } from '@/domain/activity'
import { ApiError } from '@/page/api/ApiError'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { toast, toasts } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { setQuery } from '@/page/gestures/address'
import { haptic } from '@/page/native/haptics'
import { recorder } from '@/page/recording/Recorder'
import { useNotice } from './useNotice'

// Why it was not saved: it is too short to keep, or something failed.
export type Unsaved = 'short' | 'failed'

export interface Finish {
  finish: (detail?: ActivityDetail) => void
  /** what is too short to keep goes for good */
  discard: () => void
  /** goes on after all */
  forgive: () => void
  isFinishing: boolean
  unsaved: Unsaved | null
}

// It is saved and shown at once, with a way back into it. What cannot be saved stays where it is, standing, and says why.
export function useFinish(item: ActivityLine): Finish {
  const { t } = useApp()
  const { saving, save } = useSave()
  const noticeOf = useNotice()
  const [unsaved, setUnsaved] = useState<Unsaved | null>(null)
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
    const fixes = isRoute(kind) ? (await recorder.read(id)).fixes : undefined
    const at = new Date().toISOString()
    const { item: done } = await ask(activities.finish, { params: { id }, body: { at, fixes } })
    if (fixes) await recorder.stop()
    haptic('done')
    setQuery({ id })
    toast(t('act.saved'), { action: { label: t('act.goOn'), icon: 'undo', run: () => goOn(done) } })
    invalidate(activities)
  }

  return {
    finish: (detail) =>
      void save(async () => {
        try {
          await keep(detail)
        } catch (error) {
          haptic('failed')
          setUnsaved(error instanceof ApiError && error.code === 'nothing_done' ? 'short' : 'failed')
        }
      }),
    discard: () =>
      void save(async () => {
        if (isRoute(kind)) await recorder.stop()
        await ask(activities.remove, { params: { id } })
        invalidate(activities)
      }),
    forgive: () => setUnsaved(null),
    isFinishing: saving,
    unsaved,
  }
}
