import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, Section } from '@/components/ui'
import { usePickFile } from '@/components/ui/field/usePickFile'
import { confirm } from '@/page/app/confirm'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'
import { BACKUP_TYPES } from '@/page/native/files/backup'
import { useBackup } from './useBackup'

export function BackupNow(): ReactElement {
  const { t, fmt } = useApp()
  const { last, busy, backUp, restore } = useBackup()
  const [pick, input] = usePickFile(`${BACKUP_TYPES},.json,application/json`, (file) => void restore(file))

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
    <>
      {input}
      <Section>
        <Item>
          <Row title={t('you.backup.last')} value={last ? relDay(last, t, fmt.date) : t('you.backup.never')} />
        </Item>
        <Item id="restore">
          <Row title={t('you.backup.restore')} chevron onClick={() => void askThenPick()} />
        </Item>
        <div className="sect-go">
          <button type="button" className="btn primary" disabled={busy} onClick={() => void backUp()}>
            {t('you.backup.now')}
          </button>
        </div>
      </Section>
    </>
  )
}
