import { cloneElement, type ReactElement, type ReactNode } from 'react'
import { useUiSwipeRow } from '@/frontend/hooks/ui/useUiSwipeRow'
import type { UiBoxFrame } from '@/frontend/utils/ui/uiDressed'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { UiSwipe } from '@/frontend/utils/ui/uiParts'
import { UiSwipePane } from './UiSwipePane'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSwipeRowProps {
  start?: UiSwipe | undefined
  end?: UiSwipe | undefined
  as?: UiBoxFrame
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSwipeRow({ start, end, as = <div />, children }: UiSwipeRowProps): ReactElement {
  const { outerRef, frontRef, openSide, act, handlers } = useUiSwipeRow({ start, end })
  const className = uiLooks(
    'group/item relative touch-pan-y overflow-hidden [-webkit-touch-callout:none] data-drags:select-none',
    as.props.className,
  )
  const row = { className, 'data-swipe': '', ...handlers }
  return cloneElement(
    as,
    { ref: outerRef, ...row },
    start && <UiSwipePane side="start" swipe={start} isOpen={openSide === 'start'} onAct={() => act('start')} />,
    end && <UiSwipePane side="end" swipe={end} isOpen={openSide === 'end'} onAct={() => act('end')} />,
    <div
      ref={frontRef}
      className="relative z-1 -mb-1 bg-(--ground,var(--color-page)) pb-1 [clip-path:var(--front,none)] group-data-drags/item:will-change-transform group-data-goes/item:will-change-transform"
    >
      {children}
    </div>,
  )
}
