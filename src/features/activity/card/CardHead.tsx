import type { ReactElement, ReactNode } from 'react'

interface CardHeadProps {
  title: ReactNode
  about?: string
  aside?: ReactNode
}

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
