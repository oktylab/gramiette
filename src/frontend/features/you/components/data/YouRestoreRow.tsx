import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useRef } from 'react'
import { UiPickFile } from '@/frontend/components/ui'
import { noticeQuestions } from '@/frontend/services/notices/NoticeQuestions'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { PHONE_BACKUP } from '@/frontend/config/phone'
import { useApp } from '@/frontend/hooks/app/useApp'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { restart } from '@/frontend/services/phone/phoneSaveBackup'
import { YouFileJobRow } from './YouFileJobRow'
import { isWrongFile, restoreFile } from '@/frontend/features/you/services/youRestoreFile'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouRestoreRowProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouRestoreRow(_props: YouRestoreRowProps): ReactElement {
  const { t } = useApp()

  const { mutate: restore } = useMutation({
    mutationFn: restoreFile,
    meta: { invalidates: QUERY_OUTDATES.nothing, isQuiet: true },
    onSuccess: () => {
      noticeToasts.show(t('you.backup.restored'))
      restart()
    },
    onError: (error) =>
      noticeToasts.show(isWrongFile(error) ? t('you.backup.wrong.error') : apiErrorText(error, t), { bad: true }),
  })

  const input = useRef<HTMLInputElement>(null)

  async function askThenPick(): Promise<void> {
    const isSure = await noticeQuestions.ask({
      title: t('you.backup.restore'),
      text: t('you.backup.restore.ask'),
      action: t('you.backup.restore.yes'),
      cancel: t('common.cancel'),
      danger: true,
    })
    if (isSure) input.current?.click()
  }

  return (
    <YouFileJobRow
      kind="restore"
      title={t('you.backup.restore')}
      running={t('you.backup.restoring')}
      onGo={() => void askThenPick()}
    >
      <UiPickFile
        ref={input}
        accept={`${PHONE_BACKUP.types},.json,application/json`}
        onFile={(file) => restore(file)}
      />
    </YouFileJobRow>
  )
}
