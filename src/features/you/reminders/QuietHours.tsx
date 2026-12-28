import type { ReactElement } from 'react'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Section } from '@/components/ui'
import type { UserSettings } from '@/config/settings/app'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'
import { SpanRows } from './SpanRows'

export function QuietHours(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const quiet = user.settings.quietHours
  const set = (change: Partial<UserSettings['quietHours']>): void =>
    void save({ settings: { quietHours: { ...quiet, ...change } } })
  return (
    <Section>
      <SwitchRow
        id="quiet"
        title={t('you.remind.quiet')}
        checked={quiet.enabled}
        onChange={(enabled) => set({ enabled })}
      />
      {quiet.enabled && <SpanRows name={t('you.remind.quiet')} span={quiet} onChange={set} />}
    </Section>
  )
}
