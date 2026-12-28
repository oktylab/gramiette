import type { ReactElement } from 'react'
import { Row } from './Row'

interface CreateRowProps {
  title: string
  onClick: () => void
}

// The first thing over a list of one's own: how one more gets in. An empty list has its own button.
export function CreateRow({ title, onClick }: CreateRowProps): ReactElement {
  return (
    <div className="sect-b mb-[var(--gap)]">
      <Row icon="plus" title={title} onClick={onClick} />
    </div>
  )
}
