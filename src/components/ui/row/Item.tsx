import type { ReactElement, ReactNode } from 'react'

interface ItemProps {
  id?: string | undefined
  children: ReactNode
}

export function Item({ id, children }: ItemProps): ReactElement {
  return (
    <div className="lrow-w" id={id}>
      {children}
    </div>
  )
}
