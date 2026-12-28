import type { ReactElement } from 'react'

export function DayNote({ note, onOpen }: { note: string; onOpen: () => void }): ReactElement {
  return (
    <button type="button" className="card tap day-note" onClick={onOpen}>
      {note}
    </button>
  )
}
