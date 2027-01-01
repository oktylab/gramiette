import { type ReactElement, useState } from 'react'
import { BodyPastDayPill } from '@/frontend/components/body/BodyPastDayPill'
import { FoodMealMenu } from '@/frontend/components/foods/log/FoodMealMenu'
import { UiDateSheet } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { FoodWhere } from '@/frontend/utils/foods/foodEntry'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddWherePillsProps {
  at: FoodWhere
  onChange: (at: FoodWhere) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddWherePills({ at, onChange }: AddWherePillsProps): ReactElement {
  const { t } = useApp()
  const [isAsking, setIsAsking] = useState(false)
  const today = clockCalendar.localISO()
  const setDay = (date: string): void => onChange({ ...at, date })
  return (
    <div className="relative flex min-w-0 flex-1 items-center">
      <FoodMealMenu
        at={at}
        onChange={onChange}
        look="title"
        more={['line', { label: t('food.anotherDay'), icon: 'calendar', onClick: () => setIsAsking(true) }]}
      />
      {at.date !== today && <BodyPastDayPill look="quiet" day={at.date} label={t('food.day')} onChange={setDay} />}
      {isAsking && (
        <UiDateSheet
          value={at.date}
          label={t('food.day')}
          max={today}
          onChange={setDay}
          onClose={() => setIsAsking(false)}
        />
      )}
    </div>
  )
}
