import { type ReactElement, type ReactNode, useState } from 'react'
import { Item, Later, Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { type StepId, stepTitle } from './steps'
import { StepSheet } from './StepSheet'

export interface StepRowProps {
  id: StepId
  value: string
  yours?: string | null
  formula?: string | null
  info: string | null
  papers: string[]
  children?: ReactNode
}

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
