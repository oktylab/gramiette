import type { ReactElement, ReactNode } from 'react'

interface StepViewProps {
  title: string
  children: ReactNode
}

export function StepView({ title, children }: StepViewProps): ReactElement {
  return (
    <div className="su-step">
      <h1>{title}</h1>
      <div className="grid min-w-0 grid-cols-1 content-start gap-[10px]">{children}</div>
    </div>
  )
}
