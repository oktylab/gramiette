import type { ReactElement } from 'react'
import { UiSheet } from '@/frontend/components/ui/sheet/UiSheet'
import { UiCalendar } from './UiCalendar'
import type { UiLimits } from '@/frontend/utils/ui/uiDateLimits'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiDateSheetProps extends UiLimits {
  value: string
  label: string
  onChange: (date: string) => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiDateSheet({ value, label, min, max, onChange, onClose }: UiDateSheetProps): ReactElement {
  function take(date: string): void {
    onClose()
    if (date !== value) onChange(date)
  }
  return (
    <UiSheet isOpen onClose={onClose} title={label}>
      <UiCalendar from={value} to={value} {...{ min, max }} onTake={take} />
    </UiSheet>
  )
}
