import { type ReactElement, useState } from 'react'
import { Item, Row, SwitchRow } from '@/components/ui'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { WeekSheet } from './WeekSheet'

const EVEN = [0, 0, 0, 0, 0, 0, 0]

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
    <>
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
    </>
  )
}
