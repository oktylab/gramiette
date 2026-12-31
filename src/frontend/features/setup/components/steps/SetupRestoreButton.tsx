import { useMutation } from '@tanstack/react-query'
import { PHONE_BACKUP } from '@/frontend/config/phone'
import { type ReactElement, useRef } from 'react'
import { UiPickFile, UiButton } from '@/frontend/components/ui'
import { ApiError } from '@/frontend/services/api/ApiError'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { useApp } from '@/frontend/hooks/app/useApp'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { restart, restoreBackup } from '@/frontend/services/phone/phoneSaveBackup'
import { usePhoneFileJob } from '@/frontend/hooks/phone/usePhoneFileJob'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupRestoreButtonProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupRestoreButton(_props: SetupRestoreButtonProps): ReactElement {
  const { t, fmt } = useApp()
  const job = usePhoneFileJob()
  const input = useRef<HTMLInputElement>(null)

  const {
    mutate: restore,
    isPending,
    isSuccess,
  } = useMutation({
    mutationFn: restoreBackup,
    meta: { invalidates: QUERY_OUTDATES.nothing, isQuiet: true },
    onSuccess: () => {
      noticeToasts.show(t('setup.restored'))
      restart()
    },
    onError: (error) => {
      const isOther = error instanceof ApiError && error.code === 'not_a_backup'
      noticeToasts.show(isOther ? t('setup.backup.error') : apiErrorText(error, t), { bad: true })
    },
  })

  return (
    <>
      <UiButton look="dim" isOff={isPending || isSuccess} onClick={() => input.current?.click()}>
        {job ? `${t('setup.restoring')}, ${fmt.num(Math.round(job.done * 100), 0)} %` : t('setup.backup')}
      </UiButton>
      <UiPickFile ref={input} accept={PHONE_BACKUP.types} label={t('setup.backup')} onFile={(file) => restore(file)} />
    </>
  )
}
