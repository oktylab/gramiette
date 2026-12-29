import type { ReactElement } from 'react'
import { MARK } from './Mark.const'

// The mark: a P made of one round shape, in the colour of the text.
export function Mark({ size }: { size: number }): ReactElement {
  return (
    <svg width={size} height={size} viewBox="232 222 580 580" aria-hidden="true" fill="currentColor">
      <path d={MARK} />
    </svg>
  )
}
