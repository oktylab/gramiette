import type { ReactElement, ReactNode } from 'react'

interface NumbersProps {
  /** the one that matters most */
  main: ReactNode
  unit?: ReactNode
  /** over the smaller one */
  about?: ReactNode
  second?: ReactNode
}

// The one number, and the one beside it.
export function Numbers({ main, unit, about, second }: NumbersProps): ReactElement {
  return (
    <div className="act-nums num" data-seen>
      <span>
        <b>{main}</b>
        {unit && <small>{unit}</small>}
      </span>
      <em>
        {about && <small>{about}</small>}
        {second}
      </em>
    </div>
  )
}
