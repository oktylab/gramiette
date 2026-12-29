import type { ReactElement, ReactNode } from 'react'

export interface LevelPart {
  /** of the longest bar */
  share: number
  color?: string
}

interface LevelProps {
  name: string
  value: ReactNode
  parts: LevelPart[]
}

// A name, its number, and how long that is beside the others.
export function Level({ name, value, parts }: LevelProps): ReactElement {
  return (
    <div>
      <div className="level-h">
        <span className="muted">{name}</span>
        <span className="num">{value}</span>
      </div>
      <div className="level-b" aria-hidden>
        {parts.map(({ share, color }, i) => (
          <i key={i} style={{ width: `${100 * share}%`, background: color }} />
        ))}
      </div>
    </div>
  )
}
