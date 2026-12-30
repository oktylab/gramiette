import { useState } from 'react'
import { answers } from './cache/answers'
import { Taps } from './Taps'

// `thing`: what the tap changes, so that a second tap on it takes the place of one that still waits.
type Tap<T> = (shown: T, thing: string, work: () => Promise<unknown>) => void

// For what is saved with a tap: it shows at once and is saved behind that, so quick taps are neither slow nor lost. When it
// cannot be saved, what is stored comes back.
export function useAtOnce<T>(stored: T): [shown: T, tap: Tap<T>] {
  const [tapped, setTapped] = useState<{ value: T } | null>(null)
  const [taps] = useState(() => new Taps({ arrived: () => answers.arrived(), onRest: () => setTapped(null) }))
  const tap: Tap<T> = (value, thing, work) => {
    setTapped({ value })
    taps.add(thing, work)
  }
  return [tapped ? tapped.value : stored, tap]
}
