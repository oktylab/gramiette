import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Section, SelectRow } from '@/components/ui'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { disableHealth, enableHealth, type HealthAccess, healthEnabled } from '@/page/native/health/health'
import { disableHealthRead, enableHealthRead, readOnlyFrom, useHealthRead } from '@/page/native/health/healthRead'

// Health Connect: what the app writes there, and the weight it reads from there.
export function HealthSwitches(): ReactElement {
  const { t } = useApp()
  const { on, blocked, only, sources } = useHealthRead()
  const [writes, setWrites] = useState(healthEnabled)
  const [busy, setBusy] = useState(false)
  const reads = on && !blocked

  async function allow(enable: () => Promise<HealthAccess>): Promise<void> {
    setBusy(true)
    const access = await enable().catch(() => 'unavailable' as const)
    setBusy(false)
    setWrites(healthEnabled())
    if (access !== 'on') toast(t(`you.health.${access}.error`), { bad: true })
  }

  function stopWriting(): void {
    disableHealth()
    setWrites(false)
  }

  return (
    <Section title={t('you.health')}>
      <SwitchRow
        id="health"
        title={t('you.health.write')}
        checked={writes}
        disabled={busy}
        onChange={(turned) => (turned ? void allow(enableHealth) : stopWriting())}
      />
      <SwitchRow
        id="healthRead"
        title={t('you.health.read')}
        subtitle={on && blocked ? t('you.health.blocked') : undefined}
        checked={reads}
        disabled={busy}
        onChange={(turned) => (turned ? void allow(enableHealthRead) : disableHealthRead())}
      />
      {reads && sources.length > 1 && (
        <Item>
          <SelectRow
            title={t('you.health.from')}
            value={only ?? ''}
            options={[
              { value: '', label: t('you.health.all') },
              ...sources.map(({ id, app }) => ({ value: id, label: app })),
            ]}
            onChange={(id) => readOnlyFrom(id || null)}
          />
        </Item>
      )}
    </Section>
  )
}
