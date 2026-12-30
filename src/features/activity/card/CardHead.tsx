import type { ReactElement, ReactNode } from 'react'

interface CardHeadProps {
  title: ReactNode
  /** under it, smaller */
  about?: string
  aside?: ReactNode
}

// The first lines of the card: what it tells of, and beside it one thing more.
export function CardHead({ title, about, aside }: CardHeadProps): ReactElement {
  return (
    <div className="act-head num" data-seen>
      <div>
        {title}
        {about && <p>{about}</p>}
      </div>
      {aside && <span className="act-aside">{aside}</span>}
    </div>
  )
}
