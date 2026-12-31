import type { ProgressShownDay } from '@/frontend/features/progress/utils/range/progressRange'
import type { ReactElement } from 'react'
import { UiLater } from '@/frontend/components/ui'
import { ProgressRangeButton } from './ProgressRangeButton'
import { ProgressRangeChoice } from './ProgressRangeChoice'
import { useProgressWanted } from '@/frontend/features/progress/hooks/useProgressWanted'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressRangePickerProps {
  day?: ProgressShownDay | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressRangePicker({ day }: ProgressRangePickerProps): ReactElement {
  const { shown, own } = useProgressWanted()
  return (
    <UiLater fallback={<ProgressRangeButton range={day?.isShown ? null : shown} own={own} day={day?.date} />}>
      <ProgressRangeChoice day={day} />
    </UiLater>
  )
}
