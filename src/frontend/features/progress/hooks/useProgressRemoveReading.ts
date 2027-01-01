import { useMutation } from '@tanstack/react-query'
import type { Reading } from '@/shared/schemas/body/readings'
import { useApp } from '@/frontend/hooks/app/useApp'
import { bodyMutations } from '@/frontend/queries/bodyMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useProgressRemoveReading(valueText: (value: number) => string): (reading: Reading) => void {
  const { t } = useApp()
  const { mutate: add } = useMutation(bodyMutations.add())
  const { mutate: remove } = useMutation({
    ...bodyMutations.remove(),
    onSuccess: (_answer, { id: _, ...reading }) =>
      noticeToasts.show(t('common.deleted'), {
        about: valueText(reading.value),
        icon: 'trash',
        action: noticeUndo(t, () => add([reading])),
      }),
  })
  return remove
}
