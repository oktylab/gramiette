import { type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { UI_COUNTER_LOOK, UI_COUNTER_LOOKS } from '@/frontend/config/ui/uiFieldLooks'
import { uiGlide } from '@/frontend/services/ui/uiGlide'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UiReel } from './UiReel'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiCounterProps {
  text: string
  value: number
  look?: keyof typeof UI_COUNTER_LOOKS
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiCounter({ text, value, look = 'plain' }: UiCounterProps): ReactElement {
  const box = useRef<HTMLSpanElement>(null)
  const signs = [...text]
  const { length } = signs
  const [first, setFirst] = useState<number | null>(null)
  if (first === null) setFirst(length)
  const before = useRef(length)

  useLayoutEffect(() => {
    if (box.current && length !== before.current) uiGlide(box.current, before.current - length)
    before.current = length
  }, [length])

  return (
    <span ref={box} className={uiLooks(UI_COUNTER_LOOK, UI_COUNTER_LOOKS[look])} aria-hidden="true">
      {signs.map((sign, i) => {
        const place = length - i
        if (!/\d/.test(sign)) return <span key={place}>{sign}</span>
        return <UiReel key={place} from={place > (first ?? length) ? '' : sign} sign={sign} value={value} />
      })}
    </span>
  )
}
