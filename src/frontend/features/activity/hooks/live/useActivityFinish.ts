import { useMutation } from '@tanstack/react-query'
import { useActivityNotice } from './useActivityNotice'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { setQuery } from '@/frontend/services/navigation/navigationOpenPage'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { recorder } from '@/frontend/services/recorder/Recorder'
import type { GoingActivity } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityFinish {
  finish: () => void
  isFinishing: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityFinish({ id, seconds }: GoingActivity): ActivityFinish {
  const { t } = useApp()
  const notice = useActivityNotice()
  const { mutate: reopen, isPending: isReopening } = useMutation({
    ...activityMutations.reopen(id),
    onSuccess: async ({ item }) => {
      await recorder.start({ ...item, notice })
      setQuery({ id: null })
    },
  })
  const { mutate: finish, isPending } = useMutation({
    ...activityMutations.finish(id),
    onSuccess: async ({ item }) => {
      await recorder.stop()
      phoneHaptics.feel('done')
      if (!item) return noticeToasts.show(t('activity.nothing'))
      setQuery({ id })
      noticeToasts.show(t('activity.saved'), { action: { label: t('activity.goOn'), run: goOn } })
    },
  })

  function goOn(): void {
    noticeToasts.remove()
    reopen({ seconds, at: new Date().toISOString() })
  }

  return {
    finish: () => void recorder.read(id).then(({ fixes }) => finish({ at: new Date().toISOString(), fixes })),
    isFinishing: isPending || isReopening,
  }
}
