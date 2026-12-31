import type { InputHTMLAttributes, ReactElement } from 'react'
import { UI_FIELD_INPUT_LOOKS } from '@/frontend/config/ui/uiFieldLooks'
import { UiFieldBox } from './UiFieldBox'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiTextFieldProps extends Pick<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'name' | 'maxLength' | 'inputMode' | 'enterKeyHint' | 'autoCapitalize' | 'autoFocus' | 'onBlur'
> {
  label: string
  value: string
  onChange: (text: string) => void
  placeholder?: string | undefined
  isInRow?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiTextField(props: UiTextFieldProps): ReactElement {
  const { label, value, onChange, isInRow = false, placeholder, ...given } = props
  const canFloat = !isInRow && placeholder === undefined
  const input = (
    <input
      {...given}
      placeholder={canFloat ? ' ' : placeholder}
      className={isInRow ? UI_FIELD_INPUT_LOOKS.cell : UI_FIELD_INPUT_LOOKS.line}
      data-value={isInRow ? '' : undefined}
      autoComplete="off"
      aria-label={label}
      value={value}
      onChange={({ target }) => onChange(target.value)}
    />
  )
  return isInRow ? (
    input
  ) : (
    <UiFieldBox name={label} canFloat={canFloat}>
      {input}
    </UiFieldBox>
  )
}
