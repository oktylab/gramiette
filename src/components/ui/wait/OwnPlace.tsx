'use client'
import type { ReactElement, ReactNode } from 'react'
import { InWait } from './InWait'
import { Place } from './Place'

// What waits by itself with only the logo, and leaves all around it as it is: the content of a sheet, what a search finds.
export function OwnPlace({ children }: { children: ReactNode }): ReactElement {
  return (
    <InWait value={false}>
      <Place name={null}>{children}</Place>
    </InWait>
  )
}
