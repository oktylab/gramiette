'use client'
import { type ReactElement, useState } from 'react'
import { PastDayPill } from './PastDayPill'
import { Sheet, SheetFoot, Stepper } from '@/components/ui'
import { bodyWeights } from '@/contracts/bodyWeights'
import { tenths } from '@/domain/numbers'
import { lbToKg } from '@/domain/units'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'

interface WeighSheetProps {
  lastKg: number | null
  onClose: () => void
}

export function WeighSheet({ lastKg, onClose }: WeighSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { saving, save } = useSave()
  const [value, setValue] = useState(lastKg === null ? null : tenths(fmt.weightValue(lastKg)))
  const [date, setDate] = useState(localISO())

  async function log(shown: number): Promise<void> {
    const weightKg = user.unitSystem === 'imperial' ? lbToKg(shown) : shown
    await ask(bodyWeights.save, { body: { date, weightKg } })
    invalidate(bodyWeights)
    onClose()
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={t('progress.weigh')}
      action={<PastDayPill day={date} label={t('common.date')} onChange={setDate} />}
    >
      <Stepper
        value={value}
        onChange={setValue}
        step={0.1}
        min={0}
        max={900}
        unit={fmt.weightUnit}
        ariaLabel={t('progress.weight')}
      />
      <SheetFoot label={t('common.save')} isOff={!value || saving} onGo={() => value && save(() => log(value))} />
    </Sheet>
  )
}
