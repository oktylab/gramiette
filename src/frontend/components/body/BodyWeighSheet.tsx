import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { UiAmountStepper, UiSheet, UiSheetFoot } from '@/frontend/components/ui'
import { BODY_RANGE } from '@/shared/config/body/body'
import { tenths } from '@/shared/utils/numbers'
import { lbToKg } from '@/shared/utils/units'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { BodyPastDayPill } from './BodyPastDayPill'
import { bodyMutations } from '@/frontend/queries/bodyMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface BodyWeighSheetProps {
  lastKg: number | null
  day?: string
  onClose: () => void
  onSaved?: (date: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function BodyWeighSheet({
  lastKg,
  day = clockCalendar.localISO(),
  onClose,
  onSaved,
}: BodyWeighSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const [value, setValue] = useState(lastKg === null ? null : tenths(fmt.weightValue(lastKg)))
  const [date, setDate] = useState(day)

  const { mutate: add, isPending } = useMutation({
    ...bodyMutations.add(),
    onSuccess: () => {
      onClose()
      onSaved?.(date)
    },
  })
  const log = (shown: number): void =>
    add([{ date, kind: 'weight', value: user.unitSystem === 'imperial' ? lbToKg(shown) : shown }])

  return (
    <UiSheet
      isOpen
      onClose={onClose}
      title={t('progress.weigh')}
      action={<BodyPastDayPill day={date} label={t('common.date')} onChange={setDate} />}
    >
      <UiAmountStepper
        value={value}
        onChange={setValue}
        step={0.1}
        min={Math.ceil(fmt.weightValue(BODY_RANGE.weightKg.least))}
        max={Math.floor(fmt.weightValue(BODY_RANGE.weightKg.most))}
        unit={fmt.weightUnit}
        ariaLabel={t('progress.weight')}
      />
      <UiSheetFoot label={t('common.save')} isOff={!value || isPending} onGo={() => (value ? log(value) : undefined)} />
    </UiSheet>
  )
}
