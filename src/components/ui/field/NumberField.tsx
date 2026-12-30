'use client'
import { type FocusEvent, type MouseEvent, type PointerEvent, type ReactElement, useRef, useState } from 'react'
import { Counter } from '@/components/ui/counter/Counter'
import { MOST_AMOUNT } from '@/config/limits'
import { clamp } from '@/domain/numbers'
import { FieldBox } from './FieldBox'
import { selectUntouched } from './leaveField'
import { countedText, LOOKS, typedNumber, writtenNumber } from './typedNumber'
import { useDecimalPoint } from './useDecimalPoint'

interface NumberFieldProps {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  unit?: string | undefined
  look?: keyof typeof LOOKS
  decimals?: number | undefined
  placeholder?: string | null | undefined
  takesSums?: boolean
  max?: number
  name?: string | undefined
  enterKeyHint?: 'done' | 'next'
  autoFocus?: boolean | undefined
  color?: string | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function NumberField({
  label,
  value,
  onChange,
  unit,
  look = 'row',
  decimals,
  placeholder,
  takesSums = false,
  max = MOST_AMOUNT,
  name,
  enterKeyHint = 'done',
  autoFocus,
  color,
}: NumberFieldProps): ReactElement {
  const point = useDecimalPoint()
  const [text, setText] = useState(() => writtenNumber(value, point))
  const [mine, setMine] = useState(value)
  const { onBlur: endTap, ...selectOnTap } = useSelectOnTap()
  if (!Object.is(value, mine)) {
    setMine(value)
    setText(writtenNumber(value, point))
  }

  function type(next: string): void {
    const typed = typedNumber(next, takesSums)
    if (!typed.isNumber) return
    const number = typed.value === null ? null : clamp(typed.value, 0, max)
    setText(next)
    setMine(number)
    onChange(number)
  }

  function leave(): void {
    endTap()
    setText(writtenNumber(value, point))
  }

  const counted = countedText(look, value, { point, decimals })
  const hint = placeholder ?? '0'
  const Box = look === 'wide' ? 'span' : 'label'
  const number = (
    <Box className={LOOKS[look]}>
      <span className="numf-n num" data-text={counted || text || hint}>
        <input
          className="num"
          data-sum={takesSums ? '' : undefined}
          inputMode="decimal"
          name={name}
          enterKeyHint={enterKeyHint}
          autoComplete="off"
          placeholder={hint}
          aria-label={label}
          autoFocus={autoFocus}
          value={text}
          {...selectOnTap}
          onBlur={leave}
          onKeyDown={({ key, currentTarget }) => key === 'Enter' && currentTarget.blur()}
          onChange={({ target }) => type(target.value)}
        />
        {counted && <Counter text={counted} value={Number(value)} />}
      </span>
      {unit && <span>{unit}</span>}
    </Box>
  )
  return look === 'wide' ? (
    <FieldBox name={label} color={color}>
      {number}
    </FieldBox>
  ) : (
    number
  )
}

interface SelectOnTap {
  onPointerDown: (event: PointerEvent<HTMLInputElement>) => void
  onFocus: (event: FocusEvent<HTMLInputElement>) => void
  onClick: (event: MouseEvent<HTMLInputElement>) => void
  onBlur: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useSelectOnTap(): SelectOnTap {
  const isPressed = useRef(false)
  const isFresh = useRef(false)
  return {
    onPointerDown: ({ currentTarget }) => {
      isPressed.current = document.activeElement !== currentTarget
    },
    onFocus: ({ currentTarget }) => {
      isFresh.current = isPressed.current
      isPressed.current = false
      selectUntouched(currentTarget)
    },
    onClick: ({ currentTarget }) => {
      if (!isFresh.current) return
      isFresh.current = false
      currentTarget.select()
    },
    onBlur: () => {
      isFresh.current = false
    },
  }
}
