import { type ReactElement, useRef } from 'react'
import { Item, PickFile, Row, RunningRow } from '@/components/ui'
import { useSave } from '@/page/api/useSave'
import { confirm } from '@/page/app/confirm'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { BACKUP_TYPES, restart } from '@/page/native/files/saveBackup'
import { useFileJob } from '@/page/native/files/useFileJob'
import { isWrongFile, restoreFile } from './restoreFile'

export function RestoreRow(): ReactElement {
  const { t } = useApp()
  const { save } = useSave()
  const job = useFileJob()

  async function restore(file: File): Promise<void> {
    try {
      await restoreFile(file)
    } catch (error) {
      if (!isWrongFile(error)) throw error
      return toast(t('you.backup.wrong.error'), { bad: true })
    }
    toast(t('you.backup.restored'))
    restart()
  }

  const input = useRef<HTMLInputElement>(null)

  async function askThenPick(): Promise<void> {
    const isSure = await confirm({
      title: t('you.backup.restore'),
      text: t('you.backup.restore.ask'),
      action: t('you.backup.restore.yes'),
      cancel: t('you.cancel'),
      danger: true,
    })
    if (isSure) input.current?.click()
  }

  return (
    <Item id="restore">
      <PickFile
        ref={input}
        accept={`${BACKUP_TYPES},.json,application/json`}
        onFile={(file) => void save(() => restore(file))}
      />
      {job?.kind === 'restore' ? (
        <RunningRow title={t('you.backup.restoring')} done={job.done} />
      ) : (
        <Row title={t('you.backup.restore')} chevron onClick={() => void (job || askThenPick())} />
      )}
    </Item>
  )
}
