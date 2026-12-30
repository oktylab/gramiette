import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, RunningRow } from '@/components/ui'
import { usePickFile } from '@/components/ui/field/usePickFile'
import { useSave } from '@/page/api/useSave'
import { confirm } from '@/page/app/confirm'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { BACKUP_TYPES, restart } from '@/page/native/files/backup'
import { useFileJob } from '@/page/native/files/FileJob'
import { isWrongFile, restoreFile } from './restoreFile'

// Everything is as it was in the file, so it asks first.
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

  const [pick, input] = usePickFile(`${BACKUP_TYPES},.json,application/json`, (file) => void save(() => restore(file)))

  async function askThenPick(): Promise<void> {
    const isSure = await confirm({
      title: t('you.backup.restore'),
      text: t('you.backup.restore.ask'),
      action: t('you.backup.restore.yes'),
      cancel: t('you.cancel'),
      danger: true,
    })
    if (isSure) pick()
  }

  return (
    <Item id="restore">
      {input}
      {job?.kind === 'restore' ? (
        <RunningRow title={t('you.backup.restoring')} done={job.done} />
      ) : (
        <Row title={t('you.backup.restore')} chevron onClick={() => void (job || askThenPick())} />
      )}
    </Item>
  )
}
