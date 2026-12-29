import type { ReactElement } from 'react'
import { Icon } from '@/components/ui/icon/Icon'

interface RowMarkProps {
  className: string
  icon: string
}

export function RowMark({ className, icon }: RowMarkProps): ReactElement {
  return (
    <span className={className}>
      <Icon name={icon} />
    </span>
  )
}
