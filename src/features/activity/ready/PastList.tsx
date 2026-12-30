import type { ReactElement } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { MOST } from './PastList.const'
import { PastRow } from './PastRow'

// Every way that was gone, the newest first. The last one is seen at once, and the others come up with the panel under a
// finger.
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
