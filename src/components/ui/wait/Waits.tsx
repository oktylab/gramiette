'use client'
import { type ReactElement, type ReactNode, useDeferredValue } from 'react'
import { Place } from './Place'

interface WaitsProps {
  name: string
  isLive?: boolean
  isCopy?: boolean
  children: ReactNode
}

export function Waits({ name, isLive = false, isCopy = false, children }: WaitsProps): ReactElement {
  const whole = useDeferredValue(children)
  return (
    <Place name={name} isCopy={isCopy}>
      {isLive ? children : whole}
    </Place>
  )
}
