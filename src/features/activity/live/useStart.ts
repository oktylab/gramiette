import { activities } from '@/contracts/activities'
import { type ActivityKind, isRoute } from '@/domain/activity'
import { ask, invalidate } from '@/page/api/ask'
import { type Saving, useSave } from '@/page/api/useSave'
import { localISO } from '@/page/format/days'
import { haptic } from '@/page/native/haptics'
import { recorder } from '@/page/recording/Recorder'
import { useNotice } from './useNotice'

interface Start extends Pick<Saving, 'saving'> {
  start: (kind: ActivityKind) => void
}

// The row is there first: should the recorder fail, the time is counted all the same.
export function useStart(): Start {
  const { saving, save } = useSave()
  const noticeOf = useNotice()

  function start(kind: ActivityKind): void {
    void save(async () => {
      // the phone asks by itself; refused, the time is counted all the same
      if (isRoute(kind) && (await recorder.places.allowed().catch(() => 'no')) === 'unasked')
        await recorder.places.ask()
      const at = new Date().toISOString()
      const { item } = await ask(activities.start, { body: { kind, date: localISO(), at } })
      haptic('on')
      if (isRoute(kind)) await recorder.start({ ...item, notice: noticeOf(kind) })
      invalidate(activities)
    })
  }
  return { saving, start }
}
