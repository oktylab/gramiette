import { type ReactElement, use } from 'react'
import type { ScreenAddress, ScreenTable } from './ScreenTable'

interface ScreenAtProps {
  table: ScreenTable
  at: ScreenAddress
}

export function ScreenAt({ table, at: { name, part } }: ScreenAtProps): ReactElement {
  const draw = table.isReady(name) ?? use(table.load(name))
  return draw(part)
}
