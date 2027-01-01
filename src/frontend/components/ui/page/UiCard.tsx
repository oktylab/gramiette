import type { ReactElement, ReactNode } from 'react'
import { UI_CARD_LOOKS, UI_HEAD_LOOK } from '@/frontend/config/ui/ui'
import { uiDressed, type UiFrame } from '@/frontend/utils/ui/uiDressed'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiCardProps {
  title?: ReactNode
  info?: ReactNode
  action?: ReactNode
  look?: keyof typeof UI_CARD_LOOKS
  as?: UiFrame
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiCard({ title, info, action, look = 'plain', as = <section />, children }: UiCardProps): ReactElement {
  return uiDressed(
    as,
    uiLooks('min-w-0', UI_CARD_LOOKS[look]),
    <>
      {(title || action) && (
        <div className={uiLooks(UI_HEAD_LOOK, 'mb-14 gap-10')}>
          <span className="flex min-w-0 items-center gap-8">
            <span className="min-w-0">{title}</span>
            {info}
          </span>
          {action}
        </div>
      )}
      {children}
    </>,
  )
}
