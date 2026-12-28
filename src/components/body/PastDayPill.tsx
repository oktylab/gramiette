import type { ReactElement } from 'react'
import { DatePill } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { localISO, relDay } from '@/page/format/days'

interface PastDayPillProps {
  day: string
  label: string
  onChange: (day: string) => void
}

// Today or a day before it, for what has happened.
export function PastDayPill({ day, label, onChange }: PastDayPillProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <DatePill
      value={day}
      label={label}
      max={localISO()}
      format={(shown) => relDay(shown, t, fmt.date)}
      onChange={onChange}
    />
  )
}
