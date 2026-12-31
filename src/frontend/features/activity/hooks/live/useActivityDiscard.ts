import { useMutation } from '@tanstack/react-query'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'
import { recorder } from '@/frontend/services/recorder/Recorder'
import type { GoingActivity } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityDiscard(item: GoingActivity): () => void {
  const { t } = useApp()
  const { mutate: restore } = useMutation(activityMutations.restoreGoing())
  const { mutate: discard } = useMutation({
    ...activityMutations.discard(),
    onSuccess: async () => {
      await recorder.stop()
      noticeToasts.show(t('activity.discarded'), { icon: 'trash', action: noticeUndo(t, () => restore(item)) })
    },
  })
  return () => discard(item.id)
}
