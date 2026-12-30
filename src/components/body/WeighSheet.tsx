'use client'
import { type ReactElement, useState } from 'react'
import { PastDayPill } from './PastDayPill'
import { AmountStepper, Sheet, SheetFoot } from '@/components/ui'
import { WEIGHT_KG } from '@/config/body'
import { readings } from '@/contracts/readings'
import { tenths } from '@/domain/numbers'
import { lbToKg } from '@/domain/units'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'

interface WeighSheetProps {
  lastKg: number | null
  /** the day it is for, today without one */
  day?: string
  onClose: () => void
  /** it went to this day */
  onSaved?: (date: string) => void
}

export function WeighSheet({ lastKg, day = localISO(), onClose, onSaved }: WeighSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { saving, save } = useSave()
  const [value, setValue] = useState(lastKg === null ? null : tenths(fmt.weightValue(lastKg)))
  const [date, setDate] = useState(day)

  async function log(shown: number): Promise<void> {
    const value = user.unitSystem === 'imperial' ? lbToKg(shown) : shown
    await ask(readings.save, { body: { date, kind: 'weight', value } })
    invalidate(readings)
    onClose()
    onSaved?.(date)
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={t('progress.weigh')}
      action={<PastDayPill day={date} label={t('common.date')} onChange={setDate} />}
    >
      <AmountStepper
        value={value}
        onChange={setValue}
        step={0.1}
        min={Math.ceil(fmt.weightValue(WEIGHT_KG.least))}
        max={Math.floor(fmt.weightValue(WEIGHT_KG.most))}
        unit={fmt.weightUnit}
        ariaLabel={t('progress.weight')}
      />
      <SheetFoot label={t('common.save')} isOff={!value || saving} onGo={() => value && save(() => log(value))} />
    </Sheet>
  )
}
