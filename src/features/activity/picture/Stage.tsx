import type { ReactElement, ReactNode } from 'react'
import type { Room } from '@/features/activity/panel/Layout'

interface StageProps {
  room: Room
  /** what is done now, and what more there is to say of it */
  title?: ReactNode
  about?: ReactNode
  /** the whole picture is a button that counts one */
  onCount?: { label: string; run: () => void } | undefined
  children: ReactNode
}

// The ground of every picture that is not a map.
export function Stage({ room, title, about, onCount, children }: StageProps): ReactElement {
  const inside = (
    <>
      {title && (
        <span className="act-title">
          <b>{title}</b>
          <span>{about}</span>
        </span>
      )}
      <span className="act-drawing">{children}</span>
    </>
  )
  const style = { height: room.height }
  return onCount ? (
    <button type="button" className="act-stage" style={style} aria-label={onCount.label} onClick={onCount.run}>
      {inside}
    </button>
  ) : (
    <div className={title ? 'act-stage' : 'act-stage bare'} style={style}>
      {inside}
    </div>
  )
}
