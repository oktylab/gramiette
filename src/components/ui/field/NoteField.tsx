import type { ReactElement } from 'react'
import { FieldBox } from './FieldBox'

interface NoteFieldProps {
  label: string
  value: string
  maxLength: number
  onChange: (text: string) => void
}

// Words over more than one line.
export function NoteField({ label, value, maxLength, onChange }: NoteFieldProps): ReactElement {
  return (
    <FieldBox name={label}>
      <textarea
        rows={1}
        placeholder=" "
        maxLength={maxLength}
        aria-label={label}
        value={value}
        onChange={({ target }) => onChange(target.value)}
      />
    </FieldBox>
  )
}
