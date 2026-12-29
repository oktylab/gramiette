import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { WeekSheet } from './WeekSheet'
import { EVEN } from './Weekdays.const'

// More on some days and less on others, for a week with training, or with a Sunday.
export function Weekdays({ energy }: { energy: number | undefined }): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const [isOpen, setIsOpen] = useState(false)
  const { weekdayKcal } = user.settings
  const keep = (amounts: number[] | null): void => void save({ settings: { weekdayKcal: amounts } })

  function turn(isOn: boolean): void {
    keep(isOn ? EVEN : null)
    setIsOpen(isOn)
  }

  return (
    <Section>
      <SwitchRow
        id="weekdays"
        title={t('you.plan.week')}
        checked={weekdayKcal !== null}
        disabled={!energy}
        onChange={turn}
      />
      {weekdayKcal && energy && (
        <Item>
          <Row title={t('you.plan.weekdays')} chevron onClick={() => setIsOpen(true)} />
          {isOpen && (
            <WeekSheet amounts={weekdayKcal} energy={energy} onChange={keep} onClose={() => setIsOpen(false)} />
          )}
        </Item>
      )}
    </Section>
  )
}
