import { useMutation } from '@tanstack/react-query'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { useState } from 'react'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { phoneAutoBackup } from '@/frontend/services/phone/PhoneAutoBackup'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { lastBackup, saveBackup } from '@/frontend/services/phone/phoneSaveBackup'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouBackup {
  last: string | null
  backUp: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouBackup(): YouBackup {
  const { t } = useApp()
  const { lastAt, folder } = useAppStoredValue(storageValues.autoBackup)
  const [byHand, setByHand] = useState(lastBackup)
  const byItself = lastAt ? clockCalendar.localISO(new Date(lastAt)) : null

  const { mutate: backUp } = useMutation({
    meta: { invalidates: QUERY_OUTDATES.nothing },
    mutationFn: async () => {
      if (folder && (await phoneAutoBackup.run(true))) return noticeToasts.show(t('you.backup.done'))
      await saveBackup(clockCalendar.localISO())
      setByHand(lastBackup())
    },
  })

  return {
    last: byItself && (!byHand || byItself > byHand) ? byItself : byHand,
    backUp,
  }
}
