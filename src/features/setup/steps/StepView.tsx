import type { ReactElement, ReactNode } from 'react'

interface StepViewProps {
  title: string
  children: ReactNode
}

// A question and its answers: under each other, or side by side on a phone that lies on its side.
export function StepView({ title, children }: StepViewProps): ReactElement {
  return (
    <div className="su-step">
      <h1>{title}</h1>
      <div className="grid min-w-0 grid-cols-1 content-start gap-[10px]">{children}</div>
    </div>
  )
}
