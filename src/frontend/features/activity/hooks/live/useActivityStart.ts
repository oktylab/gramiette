import { useMutation } from '@tanstack/react-query'
import { useActivityNotice } from './useActivityNotice'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { recorder } from '@/frontend/services/recorder/Recorder'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityStart {
  start: () => void
  isStarting: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityStart(): ActivityStart {
  const notice = useActivityNotice()
  const { mutate, isPending } = useMutation({
    ...activityMutations.start(),
    onSuccess: async ({ item }) => {
      phoneHaptics.feel('on')
      await recorder.start({ ...item, notice })
    },
  })
  return {
    start: () => mutate({ date: clockCalendar.localISO(), at: new Date().toISOString() }),
    isStarting: isPending,
  }
}
