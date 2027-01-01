import { type ReactElement, useLayoutEffect, useRef } from 'react'
import { UI_SUM } from '@/frontend/config/ui/uiSum'
import { useUiDecimalPoint } from '@/frontend/hooks/ui/useUiDecimalPoint'
import { uiStayAboveKeyboard } from '@/frontend/services/ui/uiStayAboveKeyboard'
import { focusedSumField, typeInto, workOut } from '@/frontend/services/ui/uiFocusedSumField'
import { isSum, readSum } from '@/frontend/utils/ui/uiSum'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSumBarProps {
  text: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSumBar({ text }: UiSumBarProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  const point = useUiDecimalPoint()
  const result = isSum(text) ? readSum(text) : null
  useLayoutEffect(() => {
    const stop = ref.current ? uiStayAboveKeyboard(ref.current) : undefined
    focusedSumField()?.scrollIntoView({ block: 'nearest' })
    return stop
  }, [])

  return (
    <div
      ref={ref}
      className="fixed inset-x-0 bottom-(--kb,0px) z-75 grid h-(--keys) grid-cols-[repeat(6,minmax(44px,1fr))_minmax(44px,1.4fr)] items-stretch bg-float ps-safe-l pe-safe-r"
      data-sum-keys=""
      role="presentation"
      onMouseDown={(event) => event.preventDefault()}
    >
      {UI_SUM.keys.map(({ label, sign }) => (
        <button
          key={sign}
          type="button"
          className="text-22 leading-1"
          data-press="now"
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
        data-press="now"
        tabIndex={-1}
        className="bg-card-3 text-16 leading-1 font-600 whitespace-nowrap tabular-nums disabled:text-22 disabled:text-label-3"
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
