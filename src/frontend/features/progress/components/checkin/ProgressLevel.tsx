import type { ProgressLevelPart } from '@/frontend/features/progress/utils/checkin/progressLevels'
import type { ReactElement, ReactNode } from 'react'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressLevelProps {
  name: string
  value: ReactNode
  parts: ProgressLevelPart[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressLevel({ name, value, parts }: ProgressLevelProps): ReactElement {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-12">
        <span className="text-label-2">{name}</span>
        <span className="tabular-nums">{value}</span>
      </div>
      <div className="mt-8 flex h-8 gap-2" aria-hidden>
        {parts.map(({ share, color }, i) => (
          <i
            key={i}
            className="rounded-[2px] bg-label-3 first:rounded-s-[8px] last:rounded-e-[8px]"
            style={{ width: `${100 * share}%`, background: color }}
          />
        ))}
      </div>
    </div>
  )
}
