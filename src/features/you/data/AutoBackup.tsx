import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, Section, SelectRow } from '@/components/ui'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import {
  BACKUP_EVERY,
  type AutoBackup as AutoBackupState,
  KEEP_CHOICES,
  pickBackupFolder,
  setBackupEvery,
  setBackupKeep,
  useAutoBackup,
} from '@/page/native/files/autoBackup'
import { useHasPlugin } from '@/page/native/native'

// Written by the app itself, into a folder the person chose. Only on the phone.
export function AutoBackup(): ReactElement | null {
  const { t } = useApp()
  const isPhone = useHasPlugin('Backup')
  const { every, folder, keep, error } = useAutoBackup()
  const { save } = useSave()
  if (!isPhone) return null
  const keeps = [...new Set([...KEEP_CHOICES, keep])].sort((a, b) => a - b)

  // without a folder there is nowhere to write; a closed picker leaves everything as it was
  async function choose(next: AutoBackupState['every']): Promise<void> {
    if (next === 'off' || folder || (await pickBackupFolder())) await setBackupEvery(next)
  }

  return (
    <Section>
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
    </Section>
  )
}
