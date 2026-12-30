import type { ReactElement, ReactNode } from 'react'

interface LevelPart {
  share: number
  color?: string
}

interface LevelProps {
  name: string
  value: ReactNode
  parts: LevelPart[]
}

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
