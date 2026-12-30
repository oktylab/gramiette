'use client'
import { type ReactElement, useState } from 'react'
import { AMOUNT_PACE } from '@/components/ui/amount/nextStep'
import { Ruler } from '@/components/ui/amount/Ruler'
import { StepButtons } from '@/components/ui/amount/StepButtons'
import { Counter } from '@/components/ui/counter/Counter'
import { Sheet } from '@/components/ui/sheet/Sheet'
import { SheetFoot } from '@/components/ui/sheet/SheetFoot'
import { clockOf, DAY_MINUTES, minutesOf } from '@/domain/clock'
import { clamp } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'

const LINE = 5

const HOUR = 60

const NOON_HOUR = 12

const NOON = NOON_HOUR * HOUR

interface TimeSheetProps {
  value: string
  label: string
  between?: { from: number; to: number } | undefined
  onChange: (time: string) => void
  onClose: () => void
}

export function TimeSheet({ value, label, between, onChange, onClose }: TimeSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const [at, setAt] = useState(() => {
    const minute = value ? minutesOf(value) : NOON
    return between && minute < between.from ? minute + DAY_MINUTES : minute
  })
  const step = (by: number): number =>
    between ? clamp(at + by, between.from, between.to) : (at + by + DAY_MINUTES) % DAY_MINUTES
  const said = (minutes: number): string => fmt.time(`2026-01-01T${clockOf(minutes)}:00`)
  function done(): void {
    onClose()
    if (clockOf(at) !== value) onChange(clockOf(at))
  }
  return (
    <Sheet open onClose={onClose} title={label}>
      <div className="amt">
        <StepButtons
          className="amt-n"
          name={t('common.minute')}
          pace={AMOUNT_PACE}
          onStep={(direction) => setAt(step(direction))}
        >
          <output className="when-now">
            <span className="sr-only">{said(at)}</span>
            <Counter text={said(at)} value={at} />
          </output>
        </StepButtons>
        <Ruler
          value={at}
          min={between ? Math.floor(between.from / LINE) * LINE : 0}
          max={between ? Math.ceil(between.to / LINE) * LINE : DAY_MINUTES - LINE}
          step={LINE}
          ten={HOUR / LINE}
          show={said}
          onChange={(minute) => setAt(between ? clamp(minute, between.from, between.to) : minute)}
        />
      </div>
      <SheetFoot label={t('common.done')} onGo={done} />
    </Sheet>
  )
}
