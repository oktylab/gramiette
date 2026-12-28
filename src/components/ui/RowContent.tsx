import type { ReactElement, ReactNode } from 'react'
import { Icon } from './Icon'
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
  // A plain name never breaks for its value: where both do not fit on one line, the value goes under it. A name with
  // more to it breaks between its words first.
  const isPlain = !subtitle && typeof title === 'string'
  const words = <RowText title={title} subtitle={subtitle} />
  return (
    <>
      {icon && marked('lrow-i', icon)}
      {value === null && words}
      {value !== null && (
        <span className={isPlain ? 'lrow-b' : 'lrow-b gives'}>
          {words}
          <span className="lrow-v">{value}</span>
        </span>
      )}
      {children}
      {chevron && marked('lrow-c', 'chevronRight')}
    </>
  )
}

const marked = (className: string, icon: string): ReactElement => (
  <span className={className}>
    <Icon name={icon} />
  </span>
)
