'use client'
import type { ReactElement, ReactNode } from 'react'
import { Place } from './Place'
import { InWait } from './useRetry'

export function OwnPlace({ children }: { children: ReactNode }): ReactElement {
  return (
    <InWait value={false}>
      <Place name={null}>{children}</Place>
    </InWait>
  )
}
