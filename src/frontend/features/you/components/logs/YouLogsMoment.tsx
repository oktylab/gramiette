import type { ReactElement } from 'react'
import { UiDatePill, UiTimePill } from '@/frontend/components/ui'
import { logClockOf } from '@/frontend/features/you/utils/data/youLogSpan'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { UiSpan } from '@/frontend/schemas/uiShapes'
import { dayOf } from '@/shared/utils/days'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouLogsMomentProps {
  label: string
  moment: number
  limits: UiSpan
  onChange: (moment: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouLogsMoment({ label, moment, limits, onChange }: YouLogsMomentProps): ReactElement {
  const { fmt } = useApp()
  const date = dayOf(new Date(moment))
  const time = logClockOf(moment)
  const change = (day: string, clock: string): void => onChange(Date.parse(`${day}T${clock}:00`))
  return (
    <div className="flex items-baseline gap-8 text-14 font-620 tabular-nums">
      <UiDatePill
        look="inline"
        label={label}
        value={date}
        min={dayOf(new Date(limits.from))}
        max={dayOf(new Date(limits.to))}
        format={(day) => fmt.date(day, { day: 'numeric', month: 'short' })}
        onChange={(day) => change(day, time)}
      />
      <UiTimePill look="inline" label={label} value={time} onChange={(clock) => change(date, clock)} />
    </div>
  )
}
