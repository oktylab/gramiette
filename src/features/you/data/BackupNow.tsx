import { type ReactElement, useState } from 'react'
import { Item, Row, RunningRow } from '@/components/ui'
import { useSave } from '@/page/api/useSave'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { localISO, relDay } from '@/page/format/days'
import { runAutoBackup } from '@/page/native/files/autoBackup'
import { lastBackup, saveBackup } from '@/page/native/files/saveBackup'
import { useAutoBackup } from '@/page/native/files/useAutoBackup'
import { useFileJob } from '@/page/native/files/useFileJob'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

interface Backup {
  last: string | null
  backUp: () => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useBackup(): Backup {
  const { t } = useApp()
  const { lastAt, folder } = useAutoBackup()
  const { save } = useSave()
  const [byHand, setByHand] = useState(lastBackup)
  const byItself = lastAt ? localISO(new Date(lastAt)) : null

  async function backUp(): Promise<void> {
    if (folder && (await runAutoBackup(true))) return toast(t('you.backup.done'))
    await saveBackup(localISO())
    setByHand(lastBackup())
  }

  return {
    last: byItself && (!byHand || byItself > byHand) ? byItself : byHand,
    backUp: () => save(backUp),
  }
}
