import type { ReactElement, ReactNode } from 'react'

interface SheetHeadProps {
  titleId: string
  title: ReactNode
  /** at the end of the title */
  action: ReactNode
}

// A sheet is pulled down by this part of it.
export function SheetHead({ titleId, title, action }: SheetHeadProps): ReactElement {
  return (
    <div className="sheet-hd">
      <div className="grab" />
      {(title || action) && (
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
          <h3 id={titleId} className="min-w-0 flex-[1_1_min-content]">
            {title}
          </h3>
          {action}
        </div>
      )}
    </div>
  )
}
