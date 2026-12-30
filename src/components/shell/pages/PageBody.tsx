import type { ComponentType, ReactElement, ReactNode } from 'react'
import { ScreenAt } from './ScreenAt'
import type { ScreenTable } from './ScreenTable'

interface PageBodyProps {
  path: string
  tab: ComponentType | undefined
  table: ScreenTable
  children: ReactNode
}

export function PageBody({ path, tab: Tab, table, children }: PageBodyProps): ReactElement {
  if (Tab) return <Tab />
  const at = table.find(path)
  return at ? <ScreenAt table={table} at={at} /> : <>{children}</>
}
