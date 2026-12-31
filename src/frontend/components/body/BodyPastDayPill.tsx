import type { ReactElement } from 'react'
import { UiDatePill } from '@/frontend/components/ui'
import type { UI_VALUE_LOOKS } from '@/frontend/config/ui/uiFieldLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { relDay } from '@/frontend/services/clock/clockDays'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface BodyPastDayPillProps {
  look?: keyof typeof UI_VALUE_LOOKS
  day: string
  label: string
  onChange: (day: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function BodyPastDayPill({ look, day, label, onChange }: BodyPastDayPillProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <UiDatePill
      look={look}
      value={day}
      label={label}
      max={clockCalendar.localISO()}
      format={(shown) => relDay(shown, t, fmt.date)}
      onChange={onChange}
    />
  )
}
