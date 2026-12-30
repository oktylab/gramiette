import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, RunningRow } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'
import { useFileJob } from '@/page/native/files/FileJob'
import { useBackup } from './useBackup'

// One tap makes one, and the same row says how far it is and when the last was made.
export function BackupNow(): ReactElement {
  const { t, fmt } = useApp()
  const { last, backUp } = useBackup()
  const job = useFileJob()
  return (
    <Item id="backup">
      {job?.kind === 'backup' ? (
        <RunningRow title={t('you.backup.running')} done={job.done} />
      ) : (
        <Row
          title={t('you.backup.now')}
          value={last ? relDay(last, t, fmt.date) : t('you.backup.never')}
          chevron
          onClick={() => void (job || backUp())}
        />
      )}
    </Item>
  )
}
