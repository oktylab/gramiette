import type { ReactElement } from 'react'
import { MARK } from '@/config/mark'

// The needle of a scale, standing in the middle, in the colour of the text.
export function Mark({ size }: { size: number }): ReactElement {
  return (
    <svg width={size} height={size} viewBox="12 10 232 232" aria-hidden="true" fill="currentColor">
      {MARK.map(({ path, strength }) => (
        <path key={path} d={path} fillOpacity={strength} />
      ))}
    </svg>
  )
}
