import { useState } from 'react'
import { answers } from '@/page/api/cache/AnswerCache'
import { Taps } from './Taps'

type Tap<T> = (shown: T, thing: string, work: () => Promise<unknown>) => void

export function useAtOnce<T>(stored: T): [shown: T, tap: Tap<T>] {
  const [tapped, setTapped] = useState<{ value: T } | null>(null)
  const [taps] = useState(() => new Taps({ arrived: () => answers.arrived(), onRest: () => setTapped(null) }))
  const tap: Tap<T> = (value, thing, work) => {
    setTapped({ value })
    taps.add(thing, work)
  }
  return [tapped ? tapped.value : stored, tap]
}
