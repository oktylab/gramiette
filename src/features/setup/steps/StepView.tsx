import type { ReactElement, ReactNode } from 'react'

interface StepViewProps {
  title: string
  /** over the title */
  mark?: ReactNode
  children: ReactNode
}

// A question and its answers: under each other, or side by side on a phone that lies on its side.
export function StepView({ title, mark, children }: StepViewProps): ReactElement {
  return (
    <div className="su-step">
      <div className={mark ? 'su-mark' : undefined}>
        {mark}
        <h1>{title}</h1>
      </div>
      <div className="grid min-w-0 grid-cols-1 content-start gap-[10px]">{children}</div>
    </div>
  )
}
