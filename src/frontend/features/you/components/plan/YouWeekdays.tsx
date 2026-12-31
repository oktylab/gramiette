import { type ReactElement, useState } from 'react'
import { UiRow, UiSwitchRow, UiRowBox } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouWeekSheet } from './YouWeekSheet'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouWeekdaysProps {
  energy: number | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouWeekdays({ energy }: YouWeekdaysProps): ReactElement {
  const { t, user } = useApp()
  const { mutate: save } = useProfileChange()
  const [isOpen, setIsOpen] = useState(false)
  const { weekdayKcal } = user.settings
  const keep = (amounts: number[] | null): void => save({ settings: { weekdayKcal: amounts } })

  function turn(isOn: boolean): void {
    keep(isOn ? [0, 0, 0, 0, 0, 0, 0] : null)
    setIsOpen(isOn)
  }

  return (
    <>
      <UiSwitchRow
        id="weekdays"
        title={t('you.plan.week')}
        isOn={weekdayKcal !== null}
        isOff={!energy}
        onChange={turn}
      />
      {weekdayKcal && energy && (
        <UiRowBox>
          <UiRow title={t('you.plan.weekdays')} hasChevron onClick={() => setIsOpen(true)} />
          {isOpen && (
            <YouWeekSheet amounts={weekdayKcal} energy={energy} onChange={keep} onClose={() => setIsOpen(false)} />
          )}
        </UiRowBox>
      )}
    </>
  )
}
