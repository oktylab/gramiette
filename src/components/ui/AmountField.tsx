'use client'
import { type ReactElement, useState } from 'react'
import { MOST_AMOUNT } from '@/config/amounts'
import { clamp } from '@/domain/numbers'
import { isSumText, readSum } from '@/rules/sum'
import { selectUntouched } from './selectUntouched'
import { writtenAmount } from './sumField'

interface AmountFieldProps {
  value: number | null
  onChange: (value: number | null) => void
  className: string
  placeholder?: string
  ariaLabel?: string
  autoFocus?: boolean
  max?: number
  /** in its form */
  name?: string
  /** what the Enter key of the phone says */
  enterKeyHint?: 'done' | 'next'
}

export function AmountField({
  value,
  onChange,
  className,
  placeholder,
  ariaLabel,
  autoFocus,
  max = MOST_AMOUNT,
  name,
  enterKeyHint = 'done',
}: AmountFieldProps): ReactElement {
  const [text, setText] = useState(() => writtenAmount(value))
  const [mine, setMine] = useState(value)
  // Changed from outside, by a chip or the stepper: the text follows.
  if (value !== mine) {
    setMine(value)
    setText(writtenAmount(value))
  }
  const type = (typed: string): void => {
    if (!isSumText(typed)) return
    setText(typed)
    const sum = readSum(typed)
    const amount = sum === null ? null : clamp(sum, 0, max)
    setMine(amount)
    onChange(amount)
  }
  return (
    <input
      data-sum=""
      className={className}
      inputMode="decimal"
      name={name}
      enterKeyHint={enterKeyHint}
      autoComplete="off"
      placeholder={placeholder}
      aria-label={ariaLabel}
      autoFocus={autoFocus}
      value={text}
      onFocus={({ currentTarget }) => selectUntouched(currentTarget)}
      onKeyDown={({ key, currentTarget }) => key === 'Enter' && currentTarget.blur()}
      onBlur={() => setText(writtenAmount(value))}
      onChange={({ target }) => type(target.value)}
    />
  )
}
