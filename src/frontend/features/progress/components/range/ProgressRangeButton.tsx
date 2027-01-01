import type { ReactElement } from 'react'
import { UiIcon, UiValueButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import {
  type ProgressRange,
  type ProgressSpan,
  spanWords,
} from '@/frontend/features/progress/utils/range/progressRange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressRangeButtonProps {
  range: ProgressRange | null
  own: ProgressSpan | null
  day?: string | undefined
  onOpen?: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressRangeButton({ range, own, day, onOpen }: ProgressRangeButtonProps): ReactElement {
  const { t, fmt } = useApp()
  const single = day && fmt.date(day, { day: 'numeric', month: 'short' })
  const name = range === 'own' && own ? spanWords(own, fmt, t) : range && t(`progress.range.${range}`)
  return (
    <UiValueButton onClick={onOpen}>
      {name ?? single}
      <UiIcon look="quiet" name="chevronDown" />
    </UiValueButton>
  )
}
