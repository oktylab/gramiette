import type { ReactElement, RefObject } from 'react'

interface PickFileProps {
  ref: RefObject<HTMLInputElement | null>
  accept: string
  label?: string
  onFile: (file: File) => void
}

export function PickFile({ ref, accept, label, onFile }: PickFileProps): ReactElement {
  return (
    <input
      ref={ref}
      type="file"
      accept={accept}
      aria-label={label}
      tabIndex={-1}
      hidden
      onChange={({ target }) => {
        const file = target.files?.[0]
        target.value = ''
        if (file) onFile(file)
      }}
    />
  )
}
