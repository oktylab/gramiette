'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui/sheet/Sheet'
import { Calendar } from './Calendar'
import type { Limits } from './limits'

interface DateSheetProps extends Limits {
  /** empty while there is none */
  value: string
  label: string
  onChange: (date: string) => void
  onClose: () => void
}

// A tap on a day takes it.
export function DateSheet({ value, label, min, max, onChange, onClose }: DateSheetProps): ReactElement {
  function take(date: string): void {
    onClose()
    if (date !== value) onChange(date)
  }
  return (
    <Sheet open onClose={onClose} title={label}>
      <Calendar from={value} to={value} {...{ min, max }} onTake={take} />
    </Sheet>
  )
}
