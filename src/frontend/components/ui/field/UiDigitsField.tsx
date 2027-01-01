import type { ReactElement, Ref } from 'react'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiDigitsFieldProps {
  ref: Ref<HTMLInputElement>
  label: string
  value: string
  most: number
  onChange: (digits: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiDigitsField({ ref, label, value, most, onChange }: UiDigitsFieldProps): ReactElement {
  return (
    <input
      ref={ref}
      className="min-h-52 w-full text-center text-[min(1.75rem,7.4vw)] font-650 tracking-[0.06em] tabular-nums outline-none placeholder:text-18 placeholder:font-450 placeholder:tracking-0 placeholder:text-label-3"
      inputMode="numeric"
      enterKeyHint="search"
      autoComplete="off"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={({ target }) => onChange(target.value.replace(/\D/g, '').slice(0, most))}
    />
  )
}
