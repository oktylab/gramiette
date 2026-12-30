'use client'
import { type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { reducedMotion } from '@/page/app/look/reducedMotion'
import { Reel } from './Reel'

const GLIDE_MS = 240

const HALF = 0.5

interface CounterProps {
  text: string
  value: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
        return <Reel key={place} from={place > first ? '' : sign} sign={sign} value={value} />
      })}
    </span>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function glideFrom(box: HTMLElement, figures: number): void {
  if (reducedMotion() || getComputedStyle(box).justifySelf !== 'center') return
  box.animate([{ transform: `translateX(${figures * HALF}ch)` }, { transform: 'none' }], {
    duration: GLIDE_MS,
    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  })
}
