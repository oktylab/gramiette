import type { ReactNode } from 'react'

// The launcher icon and the boot screen draw the same shape. The hole runs the other way round, which keeps it open.
export const MARK =
  'M326 450A196 196 0 1 1 522 646H446V710A60 60 0 0 1 326 710ZM592 450A70 70 0 1 0 452 450A70 70 0 1 0 592 450Z'

// The mark: a P made of one round shape, in the colour of the text.
export function Mark({ size }: { size: number }): ReactNode {
  return (
    <svg width={size} height={size} viewBox="232 222 580 580" aria-hidden="true" fill="currentColor">
      <path d={MARK} />
    </svg>
  )
}
