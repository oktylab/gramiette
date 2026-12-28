import type { ReactNode } from 'react'

interface Props {
  id?: string | undefined
  children: ReactNode
}

// A row that the settings search can point at (/settings/general#accent). The rows of one card are all Items.
export function Item({ id, children }: Props): ReactNode {
  return (
    <div className="lrow-w" id={id}>
      {children}
    </div>
  )
}
