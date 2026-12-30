import { activities } from '@/contracts/activities'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { localISO } from '@/page/format/days'
import { haptic } from '@/page/native/haptics'
import { recorder } from '@/page/recording/Recorder'
import { useNotice } from './useNotice'

export function useStart(): { start: () => void; saving: boolean } {
  const { saving, save } = useSave()
  const notice = useNotice()
  const start = (): void =>
    void save(async () => {
      const body = { date: localISO(), at: new Date().toISOString() }
      const { item } = await ask(activities.start, { body })
      haptic('on')
      await recorder.start({ ...item, notice })
      invalidate(activities)
    })
  return { saving, start }
}
