'use client'
import { type ReactElement, useEffect, useRef, useState } from 'react'
import { useApp } from '@/page/app/useApp'
import { typedNumber, writtenNumber } from './typedNumber'
import { useSelectOnTap } from './useSelectOnTap'

interface NumberInputProps {
  value: number | null
  onChange: (value: number | null) => void
  className: string
  placeholder?: string
  ariaLabel?: string
}

export function NumberInput({ value, onChange, className, placeholder, ariaLabel }: NumberInputProps): ReactElement {
  const { fmt } = useApp()
  // 81,4 in French: the sign that the person's language puts before the decimals.
  const point = fmt.num(1.5, 1).charAt(1)
  const [text, setText] = useState(() => writtenNumber(value, point))
  const last = useRef(value)
  const selectOnTap = useSelectOnTap()
  useEffect(() => {
    if (value === last.current) return
    setText(writtenNumber(value, point))
    last.current = value
  }, [value, point])
  return (
    <input
      className={className}
      inputMode="decimal"
      autoComplete="off"
      placeholder={placeholder}
      aria-label={ariaLabel}
      value={text}
      {...selectOnTap}
      onChange={(event) => {
        const typed = typedNumber(event.target.value)
        if (!typed.isNumber) return
        setText(event.target.value)
        last.current = typed.value
        onChange(typed.value)
      }}
    />
  )
}
