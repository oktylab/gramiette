import { useMutation } from '@tanstack/react-query'
import type { Entry } from '@/shared/schemas/diary/diaryEntries'
import { useApp } from '@/frontend/hooks/app/useApp'
import { entryAgain } from '@/frontend/utils/foods/foodEntry'
import { tidyName } from '@/frontend/utils/format/formatFoodName'
import { diaryMutations } from '@/frontend/queries/diaryMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodEntryRemove(): (entry: Entry) => void {
  const { t } = useApp()
  const { mutate: add } = useMutation(diaryMutations.add())
  const { mutate: remove } = useMutation({
    ...diaryMutations.remove(),
    onSuccess: (_answer, entry) =>
      noticeToasts.show(t('common.deleted'), {
        about: tidyName(entry.name),
        icon: 'trash',
        action: noticeUndo(t, () => add(entryAgain(entry))),
      }),
  })
  return remove
}
