import { type ReactElement, type ReactNode, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { Later, Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { StepId } from './steps'
import { StepSheet } from './StepSheet'
import { stepTitle } from './stepWords'

export interface StepRowProps {
  id: StepId
  value: string
  /** the target that stands, where it is not what the step gives */
  yours?: string | null
  /** the step with the person's own figures */
  formula?: string | null
  info: string | null
  papers: string[]
  children?: ReactNode
}

// One number of the sum; a tap shows how it is made and who found it out.
export function StepRow({ id, value, yours, ...about }: StepRowProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Item id={id}>
      <Row
        title={stepTitle(id, t)}
        subtitle={yours ? t('you.how.yours', { v: yours.replaceAll(' ', '\u00a0') }) : undefined}
        value={<span className="num">{value}</span>}
        chevron
        onClick={() => setIsOpen(true)}
      />
      {isOpen && (
        <Later>
          <StepSheet id={id} value={value} {...about} onClose={() => setIsOpen(false)} />
        </Later>
      )}
    </Item>
  )
}
