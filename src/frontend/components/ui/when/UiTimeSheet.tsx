import { type ReactElement, useState } from 'react'
import { DAY_MINUTES } from '@/shared/config/system/units'
import { clockOf, minutesOf } from '@/shared/utils/clock'
import { clamp } from '@/shared/utils/numbers'
import { UiRuler } from '@/frontend/components/ui/amount/UiRuler'
import { UiStepButtons } from '@/frontend/components/ui/amount/UiStepButtons'
import { UiNumberGroup } from '@/frontend/components/ui/amount/UiNumberGroup'
import { UiCounter } from '@/frontend/components/ui/counter/UiCounter'
import { UiSheet } from '@/frontend/components/ui/sheet/UiSheet'
import { UiSheetFoot } from '@/frontend/components/ui/sheet/UiSheetFoot'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiTimeSheetProps {
  value: string
  label: string
  between?: { from: number; to: number }
  onChange: (time: string) => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiTimeSheet({ value, label, between, onChange, onClose }: UiTimeSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const [at, setAt] = useState(() => {
    const minute = value ? minutesOf(value) : 12 * 60
    return between && minute < between.from ? minute + DAY_MINUTES : minute
  })
  const step = (by: number): number =>
    between ? clamp(at + by, between.from, between.to) : (at + by + DAY_MINUTES) % DAY_MINUTES
  const said = (minutes: number): string => fmt.clock(clockOf(minutes))

  function done(): void {
    onClose()
    if (clockOf(at) !== value) onChange(clockOf(at))
  }

  return (
    <UiSheet isOpen onClose={onClose} title={label}>
      <UiNumberGroup look="amount">
        <UiStepButtons size="amount" name={t('common.minute')} onStep={(direction) => setAt(step(direction))}>
          <output className="text-44/1.1 font-700 tracking-36">
            <span className="sr-only">{said(at)}</span>
            <UiCounter text={said(at)} value={at} />
          </output>
        </UiStepButtons>
        <UiRuler
          value={at}
          min={between ? Math.floor(between.from / 5) * 5 : 0}
          max={between ? Math.ceil(between.to / 5) * 5 : DAY_MINUTES - 5}
          step={5}
          ten={12}
          show={said}
          onChange={(minute) => setAt(between ? clamp(minute, between.from, between.to) : minute)}
        />
      </UiNumberGroup>
      <UiSheetFoot label={t('common.done')} onGo={done} />
    </UiSheet>
  )
}
