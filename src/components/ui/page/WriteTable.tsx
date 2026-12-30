import type { ReactElement, ReactNode } from 'react'
import { Section } from './Section'

interface WriteTableProps {
  title?: ReactNode
  /** beside the title */
  action?: ReactNode
  children: ReactNode
}

// Many things to fill in, as one table: a tap anywhere in a line writes in it.
export function WriteTable(props: WriteTableProps): ReactElement {
  return <Section {...props} className="wtable" />
}
