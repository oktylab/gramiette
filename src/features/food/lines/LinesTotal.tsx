import type { ReactElement } from 'react'
import { LeastText } from '@/components/food'
import { useApp } from '@/page/app/useApp'
import type { Line } from './line'
import { linesEnergy } from './linesText'

// The calories of a list, large beside its button.
export function LinesTotal({ lines }: { lines: Line[] }): ReactElement {
  const { fmt } = useApp()
  const { text, isLeast } = linesEnergy(lines, fmt)
  return (
    <span className="fig num flex-1">
      <LeastText text={text} isLeast={isLeast} />
    </span>
  )
}
