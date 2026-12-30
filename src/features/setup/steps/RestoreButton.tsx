import { type ReactElement, useRef, useState } from 'react'
import { PickFile } from '@/components/ui'
import { ApiError } from '@/page/api/ApiError'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'
import { BACKUP_TYPES, restart, restoreBackup } from '@/page/native/files/saveBackup'
import { useFileJob } from '@/page/native/files/useFileJob'

export function RestoreButton(): ReactElement {
  const { t, fmt } = useApp()
  const job = useFileJob()
  const input = useRef<HTMLInputElement>(null)
  const [isBusy, setIsBusy] = useState(false)

  async function restore(file: File): Promise<void> {
    setIsBusy(true)
    try {
      await restoreBackup(file)
      toast(t('setup.restored'))
      restart()
    } catch (error) {
      const isOther = error instanceof ApiError && error.code === 'not_a_backup'
      toast(isOther ? t('setup.backup.error') : errorText(error, t), { bad: true })
      setIsBusy(false)
    }
  }

  return (
    <>
      <button type="button" className="btn plain dim" disabled={isBusy} onClick={() => input.current?.click()}>
        {job ? `${t('setup.restoring')}, ${fmt.num(Math.round(job.done * 100), 0)} %` : t('setup.backup')}
      </button>
      <PickFile ref={input} accept={BACKUP_TYPES} label={t('setup.backup')} onFile={(file) => void restore(file)} />
    </>
  )
}
