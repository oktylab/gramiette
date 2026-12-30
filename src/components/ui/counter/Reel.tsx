'use client'
import { type ReactElement, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ReelTurns } from './ReelTurns'

interface ReelProps {
  from: string
  sign: string
  value: number
}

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
