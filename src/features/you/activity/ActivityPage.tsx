import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import { Item } from '@/components/settings/Item'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Section, SelectRow } from '@/components/ui'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { INTERVAL_IDS, recordingChoices } from '@/page/recording/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { PlaceRow } from './PlaceRow'

// All of it is off until somebody wants it, and counts from the next start on.
export function ActivityPage(): ReactElement {
  const { t } = useApp()
  const { unit } = useWay()
  const { speaks, keepsScreen, intervals } = useStoredValue(recordingChoices)
  return (
    <SettingsPage id="activity">
      <Section>
        <PlaceRow />
        <SwitchRow
          id="speaks"
          title={t(unit === 'mi' ? 'you.activity.speaks.mile' : 'you.activity.speaks')}
          checked={speaks}
          onChange={(next) => recordingChoices.change({ speaks: next })}
        />
        <SwitchRow
          id="screen"
          title={t('you.activity.screen')}
          checked={keepsScreen}
          onChange={(next) => recordingChoices.change({ keepsScreen: next })}
        />
        <Item id="intervals">
          <SelectRow
            title={t('you.activity.intervals')}
            value={intervals}
            options={INTERVAL_IDS.map((value) => ({ value, label: t(`you.activity.intervals.${value}`) }))}
            onChange={(next) => recordingChoices.change({ intervals: next })}
          />
        </Item>
      </Section>
    </SettingsPage>
  )
}
