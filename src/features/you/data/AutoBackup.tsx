import type { ReactElement } from 'react'
import { Item, Row, SelectRow } from '@/components/ui'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import {
  type AutoBackup as AutoBackupState,
  BACKUP_EVERY,
  pickBackupFolder,
  setBackupEvery,
  setBackupKeep,
} from '@/page/native/files/autoBackup'
import { useAutoBackup } from '@/page/native/files/useAutoBackup'
import { useHasPlugin } from '@/page/native/useHasPlugin'

const KEEP_CHOICES = [3, 7, 14, 30]

export function AutoBackup(): ReactElement | null {
  const { t } = useApp()
  const isPhone = useHasPlugin('Backup')
  const { every, folder, keep, error } = useAutoBackup()
  const { save } = useSave()
  if (!isPhone) return null
  const keeps = [...new Set([...KEEP_CHOICES, keep])].sort((a, b) => a - b)

  async function choose(next: AutoBackupState['every']): Promise<void> {
    if (next === 'off' || folder || (await pickBackupFolder())) await setBackupEvery(next)
  }

  return (
    <>
      <Item id="auto">
        <SelectRow
          title={t('you.auto')}
          value={every}
          options={BACKUP_EVERY.map((value) => ({
            value,
            label: value === 'off' ? t('you.off') : t(`you.auto.${value}`),
          }))}
          onChange={(next) => void save(() => choose(next))}
        />
      </Item>
      {every !== 'off' && (
        <>
          <Item>
            <Row
              title={t('you.auto.folder')}
              value={folder}
              subtitle={error ? t(`you.auto.${error.code}.error`) : undefined}
              chevron
              onClick={() =>
                void save(async () => {
                  await pickBackupFolder()
                })
              }
            />
          </Item>
          <Item>
            <SelectRow
              title={t('you.auto.keep')}
              value={keep}
              options={keeps.map((value) => ({ value, label: t('you.auto.copies', { n: value }) }))}
              onChange={setBackupKeep}
            />
          </Item>
        </>
      )}
    </>
  )
}
