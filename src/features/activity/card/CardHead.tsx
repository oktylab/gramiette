import type { ReactElement, ReactNode } from 'react'

interface CardHeadProps {
  title: ReactNode
  aside?: ReactNode
}

// The first line of the card: what it tells of, and beside it one thing more.
export function CardHead({ title, aside }: CardHeadProps): ReactElement {
  return (
    <div className="act-head num" data-seen>
      {title}
      {aside && <span className="act-aside">{aside}</span>}
    </div>
  )
}
