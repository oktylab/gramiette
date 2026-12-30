import type { InputHTMLAttributes, ReactElement } from 'react'
import { FieldBox } from './FieldBox'

type Given = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'name' | 'maxLength' | 'inputMode' | 'enterKeyHint' | 'autoCapitalize' | 'autoFocus' | 'onBlur'
>

interface TextFieldProps extends Given {
  label: string
  value: string
  onChange: (text: string) => void
  placeholder?: string
  isInRow?: boolean
}

export function TextField(props: TextFieldProps): ReactElement {
  const { label, value, onChange, isInRow = false, placeholder = isInRow ? undefined : ' ', ...given } = props
  const input = (
    <input
      {...given}
      placeholder={placeholder}
      className={isInRow ? 'val words' : undefined}
      autoComplete="off"
      aria-label={label}
      value={value}
      onChange={({ target }) => onChange(target.value)}
    />
  )
  return isInRow ? input : <FieldBox name={label}>{input}</FieldBox>
}
