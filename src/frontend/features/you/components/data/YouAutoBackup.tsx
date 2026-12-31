import { useMutation } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiRow, UiSelectRow, UiRowBox } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { PhoneBackup as AutoBackupState } from '@/frontend/schemas/phone/phoneBackup'
import { PHONE_BACKUP } from '@/frontend/config/phone'
import { phoneAutoBackup } from '@/frontend/services/phone/PhoneAutoBackup'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { usePhonePlugin } from '@/frontend/hooks/phone/usePhonePlugin'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouAutoBackupProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouAutoBackup(_props: YouAutoBackupProps): ReactElement | null {
  const { t } = useApp()
  const isPhone = usePhonePlugin('Backup')
  const { every, folder, keep, error } = useAppStoredValue(storageValues.autoBackup)
  const keeps = [...new Set([3, 7, 14, 30, keep])].sort((a, b) => a - b)

  const meta = { invalidates: QUERY_OUTDATES.nothing }
  const { mutate: pickFolder } = useMutation({ meta, mutationFn: () => phoneAutoBackup.pickFolder() })
  const { mutate: choose } = useMutation({
    meta,
    mutationFn: async (next: AutoBackupState['every']) => {
      if (next === 'off' || folder || (await phoneAutoBackup.pickFolder())) await phoneAutoBackup.setEvery(next)
    },
  })
  if (!isPhone) return null

  return (
    <>
      <UiRowBox id="auto">
        <UiSelectRow
          title={t('you.auto')}
          options={uiChoices(PHONE_BACKUP.every.map((value) => ({
            value,
            label: value === 'off' ? t('you.off') : t(`you.auto.${value}`),
          })), every, (next) => choose(next))}
        />
      </UiRowBox>
      {every !== 'off' && (
        <>
          <UiRowBox>
            <UiRow
              title={t('you.auto.folder')}
              value={folder}
              subtitle={error ? t(`you.auto.${error.code}.error`) : undefined}
              hasChevron
              onClick={() => pickFolder()}
            />
          </UiRowBox>
          <UiRowBox>
            <UiSelectRow
              title={t('you.auto.keep')}
              options={uiChoices(keeps.map((value) => ({ value, label: t('you.auto.copies', { n: value }) })), keep, (copies) => storageValues.autoBackup.change({ keep: copies }))}
            />
          </UiRowBox>
        </>
      )}
    </>
  )
}
