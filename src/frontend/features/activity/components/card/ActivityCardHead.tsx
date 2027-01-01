import type { ReactElement, ReactNode } from 'react'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityCardHeadProps {
  mark?: ReactNode
  title: ReactNode
  about?: string
  aside?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityCardHead({ mark, title, about, aside }: ActivityCardHeadProps): ReactElement {
  return (
    <div
      className={uiLooks(
        'top-0 z-1 -mx-20 flex min-h-40 items-center justify-between gap-12 px-20 tabular-nums',
        !mark &&
          'group-data-up/act:sticky group-data-up/act:bg-[linear-gradient(var(--color-layer)_calc(100%-8px),transparent)]',
      )}
      data-seen
    >
      <div>
        {mark ? (
          <span className="flex items-center gap-12 text-19 font-640 tracking-15" role="status">
            {mark}
            {title}
          </span>
        ) : (
          <h1 className="text-19 font-640 tracking-15">{title}</h1>
        )}
        {about && <p className="text-15 text-label-2">{about}</p>}
      </div>
      {aside && <span className="flex flex-none items-center gap-12 text-label-2 empty:hidden">{aside}</span>}
    </div>
  )
}
