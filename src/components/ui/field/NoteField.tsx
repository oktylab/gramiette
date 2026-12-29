import type { ReactElement } from 'react'

interface NoteFieldProps {
  label: string
  value: string
  maxLength: number
  onChange: (text: string) => void
}

// Words over more than one line.
export function NoteField({ label, value, maxLength, onChange }: NoteFieldProps): ReactElement {
  return (
    <textarea
      className="field"
      rows={3}
      maxLength={maxLength}
      placeholder={label}
      aria-label={label}
      value={value}
      onChange={({ target }) => onChange(target.value)}
    />
  )
}
