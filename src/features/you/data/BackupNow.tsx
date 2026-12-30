import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'
import { useBackup } from './useBackup'

// One tap makes one, and the same row says when the last was made.
export function BackupNow(): ReactElement {
  const { t, fmt } = useApp()
  const { last, busy, backUp } = useBackup()
  return (
    <Item id="backup">
      <Row
        title={t('you.backup.now')}
        value={last ? relDay(last, t, fmt.date) : t('you.backup.never')}
        chevron
        onClick={() => void (busy || backUp())}
      />
    </Item>
  )
}
