'use client'
import { type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { glideFrom } from './glideFrom'
import { Reel } from './Reel'

interface CounterProps {
  /** as it is written */
  text: string
  /** the number that it says, or anything that grows with it */
  value: number
}

// A number that rolls to the next one, as on a counter with wheels. Each figure keeps its place from the right, so the
// tens stay the tens when there is one more in front. A screen reader needs the number beside it.
export function Counter({ text, value }: CounterProps): ReactElement {
  const box = useRef<HTMLSpanElement>(null)
  const signs = [...text]
  const { length } = signs
  const [first] = useState(length)
  const before = useRef(length)
  useLayoutEffect(() => {
    if (box.current && length !== before.current) glideFrom(box.current, before.current - length)
    before.current = length
  }, [length])
  return (
    <span ref={box} className="counter num" aria-hidden="true">
      {signs.map((sign, i) => {
        const place = length - i
        if (!/\d/.test(sign)) return <span key={place}>{sign}</span>
        // one that comes later rolls in, too
        return <Reel key={place} from={place > first ? '' : sign} sign={sign} value={value} />
      })}
    </span>
  )
}
