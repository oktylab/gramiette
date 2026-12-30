import type { ReactElement } from 'react'
import { LeastText } from '@/components/nutrients/LeastText'
import { useApp } from '@/page/app/useApp'
import { type Line, linesEnergy } from './line'

export function LinesTotal({ lines }: { lines: Line[] }): ReactElement {
  const { fmt } = useApp()
  const { text, isLeast } = linesEnergy(lines, fmt)
  return (
    <span className="fig num flex-1">
      <LeastText text={text} isLeast={isLeast} />
    </span>
  )
}
