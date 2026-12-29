import type { ReactElement } from 'react'
import { GAP } from './Skeleton.const'

interface SkeletonProps {
  height: number
  width?: string
  /** to what follows */
  gap?: number
}

// Holds the place of something that is still being read, in about its size.
export function Skeleton({ height, width, gap = GAP }: SkeletonProps): ReactElement {
  return <div aria-hidden className="skeleton" style={{ height, width, marginBottom: gap }} />
}
