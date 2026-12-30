import type { ReactElement, ReactNode } from 'react'
import { Ruler } from '@/components/ui'
import { StepView } from '@/features/setup/steps/StepView'

interface NumberStepProps {
  title: string
  /** by which the screen finds the one that is wrong */
  field: string
  /** the number, large, and typed after a tap */
  children: ReactNode
  error: string | undefined
  ruler: { value: number; min: number; max: number; step: number; ten?: number; show: (value: number) => string }
  onChange: (value: number) => void
  /** cm or feet */
  under?: ReactNode
}

// A question that is answered with one number.
export function NumberStep({ title, field, children, error, ruler, onChange, under }: NumberStepProps): ReactElement {
  return (
    <StepView title={title}>
      <div className="su-number" data-field={field}>
        <div className="su-value">{children}</div>
        <Ruler {...ruler} onChange={onChange} />
        <p className="su-error text-danger" role="alert">
          {error}
        </p>
        {under}
      </div>
    </StepView>
  )
}
