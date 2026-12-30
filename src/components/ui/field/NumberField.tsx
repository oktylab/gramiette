'use client'
import { type ReactElement, useState } from 'react'
import { MOST_AMOUNT } from '@/config/amounts'
import { clamp } from '@/domain/numbers'
import { FieldBox } from './FieldBox'
import { typedNumber, writtenNumber } from './typedNumber'
import { useDecimalPoint } from './useDecimalPoint'
import { useSelectOnTap } from './useSelectOnTap'
import { LOOKS } from './NumberField.const'

export interface NumberFieldProps {
  /** said by a screen reader */
  label: string
  value: number | null
  onChange: (value: number | null) => void
  /** always in the field, after the number */
  unit?: string | undefined
  look?: keyof typeof LOOKS
  /** in the empty field: what counts as long as nothing is typed, 0 without it */
  placeholder?: string | null | undefined
  /** "145+20" is taken, and the signs for it lie over the keyboard */
  takesSums?: boolean
  max?: number
  /** in its form */
  name?: string | undefined
  /** what the Enter key of the phone says */
  enterKeyHint?: 'done' | 'next'
  autoFocus?: boolean | undefined
  /** of a macro, before the name of a wide one */
  color?: string | undefined
}

// Every number that is typed anywhere in the app.
export function NumberField({
  label,
  value,
  onChange,
  unit,
  look = 'row',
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
  // Changed from outside, by a chip or a button: the text follows.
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

  const Box = look === 'wide' ? 'span' : 'label'
  const number = (
    <Box className={LOOKS[look]}>
      <span className="numf-n num" data-text={text || (placeholder ?? '0')}>
        <input
          className="num"
          data-sum={takesSums ? '' : undefined}
          inputMode="decimal"
          name={name}
          enterKeyHint={enterKeyHint}
          autoComplete="off"
          placeholder={placeholder ?? '0'}
          aria-label={label}
          autoFocus={autoFocus}
          value={text}
          {...selectOnTap}
          onBlur={leave}
          onKeyDown={({ key, currentTarget }) => key === 'Enter' && currentTarget.blur()}
          onChange={({ target }) => type(target.value)}
        />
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
