import { type ReactElement, useLayoutEffect, useRef } from 'react'
import { useDecimalPoint } from '@/components/ui/field/useDecimalPoint'
import { stayAboveKeyboard } from '@/components/ui/sheet/stayAboveKeyboard'
import { focusedSumField, typeInto, workOut } from './focusedSumField'
import { isSum, readSum } from './sum'

const KEYS = [
  { label: '+', sign: '+' },
  { label: '−', sign: '-' },
  { label: '×', sign: '×' },
  { label: '÷', sign: '/' },
  { label: '(', sign: '(' },
  { label: ')', sign: ')' },
]

export function SumBar({ text }: { text: string }): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  const point = useDecimalPoint()
  const result = isSum(text) ? readSum(text) : null
  useLayoutEffect(() => {
    const stop = ref.current ? stayAboveKeyboard(ref.current) : undefined
    focusedSumField()?.scrollIntoView({ block: 'nearest' })
    return stop
  }, [])

  return (
    <div ref={ref} className="sumkeys" onMouseDown={(event) => event.preventDefault()}>
      {KEYS.map(({ label, sign }) => (
        <button
          key={sign}
          type="button"
          tabIndex={-1}
          onClick={() => {
            const field = focusedSumField()
            if (field) typeInto(field, sign)
          }}
        >
          {label}
        </button>
      ))}
      <button
        type="button"
        tabIndex={-1}
        className="num"
        disabled={result === null}
        onClick={() => {
          const field = focusedSumField()
          if (field && result !== null) workOut(field, result, point)
        }}
      >
        {result === null ? '=' : `= ${Math.round(result)}`}
      </button>
    </div>
  )
}
