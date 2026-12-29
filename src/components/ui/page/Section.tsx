import type { ReactElement, ReactNode } from 'react'

interface SectionProps {
  title?: ReactNode
  /** beside the title */
  action?: ReactNode
  children: ReactNode
  className?: string
}

export function Section({ title, action, children, className = '' }: SectionProps): ReactElement {
  const hasHead = !!title || !!action
  return (
    <section className={`sect ${className}`}>
      {hasHead && (
        <div className="sect-t">
          <span className="min-w-0">{title}</span>
          {action}
        </div>
      )}
      <div className="sect-b">{children}</div>
    </section>
  )
}
