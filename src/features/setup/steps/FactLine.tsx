import type { ReactElement, ReactNode } from 'react'
import type { Problem } from '@/features/setup/draft/draft'

interface FactLineProps {
  field?: Problem['field']
  label: string
  error?: string | undefined
  note?: string | undefined
  isWide?: boolean
  isEmpty?: boolean
  children: ReactNode
}

export function FactLine({ field, label, error, note, isWide, isEmpty, children }: FactLineProps): ReactElement {
  const look = ['su-line', isWide && 'wide', isEmpty && 'none'].filter(Boolean).join(' ')
  return (
    <div className={look} data-field={field}>
      <span className="min-w-0">
        {label}
        {error && (
          <span className="block text-[.875rem] text-danger" role="alert">
            {error}
          </span>
        )}
        {note && !error && <span className="small muted block">{note}</span>}
      </span>
      {children}
    </div>
  )
}
