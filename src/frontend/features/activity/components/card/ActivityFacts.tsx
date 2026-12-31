import type { ActivityFact } from '@/frontend/features/activity/utils/view/activityFacts'
import { ACTIVITY_FACT_LOOKS } from '@/frontend/features/activity/config/activityCard'
import type { ReactElement } from 'react'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityFactsProps {
  facts: (ActivityFact | null)[]
  isLive?: boolean
  isQuiet?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityFacts({ facts, isLive = false, isQuiet = false }: ActivityFactsProps): ReactElement {
  const sizeAt = (i: number): keyof typeof ACTIVITY_FACT_LOOKS => {
    if (isLive && i === 0) return 'lead'
    return i < (isLive ? 2 : 3) ? 'large' : 'plain'
  }
  return (
    <dl
      className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(max(5.4rem,(100%-24px)/3),1fr))] gap-x-12 gap-y-16"
      data-seen
    >
      {facts
        .filter((fact) => fact !== null)
        .map(({ name, more, value, unit }, i) => {
          const size = sizeAt(i)
          return (
            <div key={name} className={uiLooks('grid content-end gap-3', size === 'lead' && 'col-span-2')}>
              <dt className="text-15/1.2 text-label-2">
                {name}
                {more && <span className="ms-8 whitespace-nowrap">{more}</span>}
              </dt>
              <dd
                className={uiLooks(
                  'whitespace-nowrap transition-[color] duration-med',
                  ACTIVITY_FACT_LOOKS[size],
                  isQuiet && 'text-label-2',
                )}
              >
                {value}
                {unit && <small className="ms-3 text-16 font-550 tracking-0 text-label-2">{unit}</small>}
              </dd>
            </div>
          )
        })}
    </dl>
  )
}
