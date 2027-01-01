import { type ReactElement, type ReactNode, useState } from 'react'
import { UiLater, UiRow, UiRowBox } from '@/frontend/components/ui'
import { stepTitle, type YouStepShown } from '@/frontend/features/you/utils/maths/youSteps'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouStepSheet } from './YouStepSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouStepRowProps {
  step: YouStepShown
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouStepRow({ step, children }: YouStepRowProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const { id, value, yours } = step
  return (
    <UiRowBox id={id}>
      <UiRow
        title={stepTitle(id, t)}
        subtitle={yours ? t('you.how.yours', { v: yours.replaceAll(' ', '\u00a0') }) : undefined}
        value={<span className="tabular-nums">{value}</span>}
        hasChevron
        onClick={() => setIsOpen(true)}
      />
      {isOpen && (
        <UiLater>
          <YouStepSheet step={step} onClose={() => setIsOpen(false)}>
            {children}
          </YouStepSheet>
        </UiLater>
      )}
    </UiRowBox>
  )
}
