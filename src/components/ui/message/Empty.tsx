'use client'
import type { ReactElement, ReactNode } from 'react'
import { Icon } from '@/components/ui/icon/Icon'

interface EmptyProps {
  icon: string
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
}

export function Empty({ icon, title, children, action }: EmptyProps): ReactElement {
  return (
    <div className="empty">
      <Icon name={icon} />
      <b>{title}</b>
      {children && <div className="small">{children}</div>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
