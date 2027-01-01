import { storageValues } from '@/frontend/services/storage/StorageValues'
import { type ReactElement, useState } from 'react'
import { UiSection, UiSelectRow, UiSwitchRow, UiRowBox } from '@/frontend/components/ui'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { phoneScale } from '@/frontend/services/phone/PhoneScale'
import { useApp } from '@/frontend/hooks/app/useApp'
import { disableHealth, enableHealth, type PhoneHealthAccess, healthEnabled } from '@/frontend/services/phone/phoneHealth'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouHealthSwitchesProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouHealthSwitches(_props: YouHealthSwitchesProps): ReactElement {
  const { t } = useApp()
  const { on, blocked, only, sources } = useAppStoredValue(storageValues.healthRead)
  const [writes, setWrites] = useState(healthEnabled)
  const [busy, setBusy] = useState(false)
  const reads = on && !blocked

  async function allow(enable: () => Promise<PhoneHealthAccess>): Promise<void> {
    setBusy(true)
    const access = await enable().catch(() => 'unavailable' as const)
    setBusy(false)
    setWrites(healthEnabled())
    if (access !== 'on') noticeToasts.show(t(`you.health.${access}.error`), { bad: true })
  }

  function stopWriting(): void {
    disableHealth()
    setWrites(false)
  }

  return (
    <UiSection title={t('you.health')}>
      <UiSwitchRow
        id="health"
        title={t('you.health.write')}
        isOn={writes}
        isOff={busy}
        onChange={(turned) => (turned ? void allow(enableHealth) : stopWriting())}
      />
      <UiSwitchRow
        id="healthRead"
        title={t('you.health.read')}
        subtitle={on && blocked ? t('you.health.blocked') : undefined}
        isOn={reads}
        isOff={busy}
        onChange={(turned) => (turned ? void allow(() => phoneScale.enable()) : phoneScale.disable())}
      />
      {reads && sources.length > 1 && (
        <UiRowBox>
          <UiSelectRow
            title={t('you.health.from')} none={only ?? ''}
            options={uiChoices([
              { value: '', label: t('you.health.all') },
              ...sources.map(({ id, app }) => ({ value: id, label: app })),
            ], only ?? '', (id) => phoneScale.readOnlyFrom(id || null))}
          />
        </UiRowBox>
      )}
    </UiSection>
  )
}
