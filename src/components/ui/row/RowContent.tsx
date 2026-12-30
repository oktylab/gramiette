import type { ReactElement, ReactNode } from 'react'
import { Later } from '@/components/ui/wait/Later'
import { RowMark } from './RowMark'
import { RowText } from './RowText'

export interface RowContentProps {
  icon?: string
  title: ReactNode
  subtitle?: ReactNode
  value?: ReactNode
  chevron?: boolean
  children?: ReactNode
}

export function RowContent(props: RowContentProps): ReactElement {
  const { icon, title, subtitle, value = null, chevron, children } = props
  const isPlain = !subtitle && typeof title === 'string'
  const words = <RowText title={title} subtitle={subtitle} />
  return (
    <>
      {icon && <RowMark className="lrow-i" icon={icon} />}
      {value === null && words}
      {value !== null && (
        <span className={isPlain ? 'lrow-b' : 'lrow-b gives'}>
          {words}
          <span className="lrow-v">
            <Later>{value}</Later>
          </span>
        </span>
      )}
      {children}
      {chevron && <RowMark className="lrow-c" icon="chevronRight" />}
    </>
  )
}
