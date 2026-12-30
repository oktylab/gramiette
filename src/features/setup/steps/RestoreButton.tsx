import { type ChangeEvent, type ReactElement, useRef, useState } from 'react'
import { ApiError } from '@/page/api/ApiError'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'
import { useFileJob } from '@/page/native/files/FileJob'
import { BACKUP_TYPES, restart, restoreBackup } from '@/page/native/files/backup'

// For who comes from another phone.
export function RestoreButton(): ReactElement {
  const { t, fmt } = useApp()
  const job = useFileJob()
  const input = useRef<HTMLInputElement>(null)
  // It stays after a success, because then the app starts over.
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

  function take({ target }: ChangeEvent<HTMLInputElement>): void {
    const file = target.files?.[0]
    // So that the same file can be picked again.
    target.value = ''
    if (file) void restore(file)
  }

  return (
    <>
      <button type="button" className="btn plain dim" disabled={isBusy} onClick={() => input.current?.click()}>
        {job ? `${t('setup.restoring')}, ${fmt.num(Math.round(job.done * 100), 0)} %` : t('setup.backup')}
      </button>
      <input ref={input} type="file" accept={BACKUP_TYPES} aria-label={t('setup.backup')} hidden onChange={take} />
    </>
  )
}
