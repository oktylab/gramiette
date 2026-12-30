'use client'
import { type ReactElement, type ReactNode, useDeferredValue } from 'react'
import { Place } from './Place'

interface WaitsProps {
  /** its own in the whole app: the look of the place is remembered by it */
  name: string
  /** what it is given counts for what is there already, as for a line that a finger moves: nothing waits for the rest */
  isLive?: boolean
  /** the same place once more, as the days beside the shown one: it has the same shape, which is not learnt from it */
  isCopy?: boolean
  children: ReactNode
}

// Around what appears together. While its data is on the way it shows the look it had the last time, with the logo moving
// in it, then the real thing in the same size; an error gets a button to try again. What is asked for next, such as
// another day, replaces what is there once all of it has come. A field somebody writes in stays outside of it.
export function Waits({ name, isLive = false, isCopy = false, children }: WaitsProps): ReactElement {
  const whole = useDeferredValue(children)
  return (
    <Place name={name} isCopy={isCopy}>
      {isLive ? children : whole}
    </Place>
  )
}
