import type { ReactElement } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { PastRow } from './PastRow'

const MOST = 100

export function PastList({ list, isOpen }: { list: ActivityLine[]; isOpen: boolean }): ReactElement {
  const [last, ...before] = list.slice(0, MOST)
  return (
    <div className="act-rows act-past">
      {last && (
        <div data-seen>
          <PastRow item={last} />
        </div>
      )}
      <div inert={!isOpen}>
        {before.map((item) => (
          <PastRow key={item.id} item={item} />
        ))}
      </div>
    </div>
  )
}
