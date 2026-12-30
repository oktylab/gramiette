import { useState } from 'react'
import { useSave } from '@/page/api/useSave'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { runAutoBackup, useAutoBackup } from '@/page/native/files/autoBackup'
import { lastBackup, saveBackup } from '@/page/native/files/backup'

interface Backup {
  /** the day of the newest one, by hand or by itself */
  last: string | null
  busy: boolean
  backUp: () => Promise<void>
}

export function useBackup(): Backup {
  const { t } = useApp()
  const { lastAt, folder } = useAutoBackup()
  const { saving, save } = useSave()
  const [byHand, setByHand] = useState(lastBackup)
  const byItself = lastAt ? localISO(new Date(lastAt)) : null

  // with a folder it goes there; without one, or when that fails, the person says where
  async function backUp(): Promise<void> {
    if (folder && (await runAutoBackup(true))) return toast(t('you.backup.done'))
    await saveBackup(localISO())
    setByHand(lastBackup())
  }

  return {
    last: byItself && (!byHand || byItself > byHand) ? byItself : byHand,
    busy: saving,
    backUp: () => save(backUp),
  }
}
