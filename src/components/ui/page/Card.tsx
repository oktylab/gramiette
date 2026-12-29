'use client'
import type { ReactElement, ReactNode } from 'react'

interface CardProps {
  title?: ReactNode
  info?: ReactNode
  action?: ReactNode
  children: ReactNode
}

export function Card({ title, info, action, children }: CardProps): ReactElement {
  return (
    <section className="card">
      {(title || action) && (
        <div className="card-h">
          <span className="flex min-w-0 items-center gap-2">
            <span className="min-w-0">{title}</span>
            {info}
          </span>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
