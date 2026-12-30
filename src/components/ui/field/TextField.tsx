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
  /** an example in the empty field, never its name */
  placeholder?: string
  /** in a row, where its name stands already */
  isInRow?: boolean
}

// Every line of words that is typed anywhere in the app.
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
