'use client'
import { type ReactElement, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ReelTurns } from './ReelTurns'

interface ReelProps {
  /** what stood there before the first one */
  from: string
  sign: string
  /** the whole number, which says to which side it turns */
  value: number
}

// One figure of a counter.
export function Reel({ from, sign, value }: ReelProps): ReactElement {
  const box = useRef<HTMLSpanElement>(null)
  const [turns] = useState(() => new ReelTurns(from, value))
  useLayoutEffect(() => {
    if (box.current) turns.turn(box.current, sign, value)
  }, [turns, sign, value])
  useEffect(() => turns.stop, [turns])
  return (
    <span ref={box} className="reel">
      <b />
      <b />
    </span>
  )
}
