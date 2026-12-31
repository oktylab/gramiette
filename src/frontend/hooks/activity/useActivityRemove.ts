import { type DefaultError, useMutation, type UseMutateFunction } from '@tanstack/react-query'
import type { Activity } from '@/shared/schemas/activity/activities'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'
import { titleOf } from '@/frontend/utils/activity/activityText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityRemove(): UseMutateFunction<Activity, DefaultError, string> {
  const { t } = useApp()
  const { mutate: restore } = useMutation(activityMutations.restore())
  const { mutate: remove } = useMutation({
    ...activityMutations.remove(),
    onSuccess: ({ kcal: _kcal, ...before }) =>
      noticeToasts.show(t('common.deleted'), {
        about: titleOf(before, t),
        icon: 'trash',
        action: noticeUndo(t, () => restore(before)),
      }),
  })
  return remove
}
