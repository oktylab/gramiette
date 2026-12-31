import { type ReactElement, useEffect, useLayoutEffect, useRef } from 'react'
import { UiReelTurns } from '@/frontend/services/ui/UiReelTurns'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiReelProps {
  from: string
  sign: string
  value: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiReel({ from, sign, value }: UiReelProps): ReactElement {
  const box = useRef<HTMLSpanElement>(null)
  const turns = useRef<UiReelTurns>(null)
  useLayoutEffect(() => {
    turns.current ??= new UiReelTurns(from, value)
    if (box.current) turns.current.turn(box.current, sign, value)
  }, [from, sign, value])
  useEffect(() => () => turns.current?.stop(), [])
  return (
    <span ref={box} className="relative w-[1ch] before:invisible before:content-['0']">
      <span className="absolute inset-0 text-center will-change-transform" />
      <span className="absolute inset-0 text-center will-change-transform" />
    </span>
  )
}
