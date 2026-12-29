'use client'
import { type ReactElement, useState } from 'react'
import { DayPicker, SheetFoot, Stepper } from '@/components/ui'
import { MOST_DOSE_SERVINGS } from '@/config/amounts'
import type { Supplement } from '@/contracts/supplements'
import type { SupplementSchedule } from '@/domain/supplements'
import { doseText } from '@/features/supplements/doseText'
import { useApp } from '@/page/app/useApp'
import { scheduleOf } from './scheduleOf'
import { TimesPicker } from './TimesPicker'

export interface ScheduleFormProps {
  supplement: Supplement
  schedule: SupplementSchedule | null
  saveLabel: string
  /** null: nothing was chosen. Answers whether it was kept */
  onSave: (schedule: SupplementSchedule | null) => Promise<boolean>
  onDone: () => void
}

export function ScheduleForm({ supplement, schedule, saveLabel, onSave, onDone }: ScheduleFormProps): ReactElement {
  const { t, fmt } = useApp()
  const [servings, setServings] = useState<number | null>(schedule?.servings ?? 1)
  const [times, setTimes] = useState(schedule?.times ?? [])
  const [days, setDays] = useState(schedule?.days.length ? schedule.days : fmt.weekdays)
  const [isBusy, setBusy] = useState(false)

  async function save(): Promise<void> {
    setBusy(true)
    const isKept = await onSave(scheduleOf({ times, days, servings: servings ?? 1 }))
    setBusy(false)
    if (isKept) onDone()
  }

  return (
    <>
      <div className="grid gap-6">
        <div>
          <Stepper
            value={servings}
            onChange={setServings}
            step={1}
            min={0.5}
            max={MOST_DOSE_SERVINGS}
            ariaLabel={t('supplements.servings')}
          />
          <p className="small muted mt-2 text-center">{servings ? doseText(supplement, servings, t, fmt) : ''}</p>
        </div>
        <TimesPicker value={times} onChange={setTimes} />
        <DayPicker value={days} onChange={setDays} label={t('supplements.days')} min={1} />
      </div>
      <SheetFoot label={saveLabel} isOff={isBusy || !servings} onGo={save} />
    </>
  )
}
