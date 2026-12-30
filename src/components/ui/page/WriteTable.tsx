import type { ReactElement, ReactNode } from 'react'
import { Section } from './Section'

interface WriteTableProps {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
}

export function WriteTable(props: WriteTableProps): ReactElement {
  return <Section {...props} className="wtable" />
}
