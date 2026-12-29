import type { InputHTMLAttributes, ReactElement } from 'react'

type Given = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'name' | 'maxLength' | 'inputMode' | 'enterKeyHint' | 'autoCapitalize' | 'autoFocus' | 'onBlur'
>

interface TextFieldProps extends Given {
  label: string
  value: string
  onChange: (text: string) => void
  /** in the empty field; without it the name of the field, or a dash where the name stands beside it */
  placeholder?: string
  /** beside its name */
  isInRow?: boolean
}

// Every line of words that is typed anywhere in the app.
export function TextField(props: TextFieldProps): ReactElement {
  const { label, value, onChange, isInRow = false, placeholder = isInRow ? '–' : label, ...given } = props
  return (
    <input
      {...given}
      className={isInRow ? 'field in-row words' : 'field'}
      autoComplete="off"
      placeholder={placeholder}
      aria-label={label}
      value={value}
      onChange={({ target }) => onChange(target.value)}
    />
  )
}
