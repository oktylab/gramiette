import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { UI_PANE_GROUND_LOOKS, UI_PANE_LOOKS } from '@/frontend/config/ui/uiRows'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { GestureSide } from '@/frontend/utils/gestures/gestureRowSwipe'
import type { UiSwipe } from '@/frontend/utils/ui/uiParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSwipePaneProps {
  side: GestureSide
  swipe: UiSwipe
  isOpen: boolean
  onAct: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSwipePane({ side, swipe, isOpen, onAct }: UiSwipePaneProps): ReactElement {
  const { icon, label, isRemoval } = swipe
  return (
    <button
      type="button"
      data-pane={side}
      className={uiLooks(
        'group/pane invisible absolute inset-0 z-0 flex w-full items-center',
        UI_PANE_LOOKS[side],
        isRemoval ? UI_PANE_GROUND_LOOKS.removal : UI_PANE_GROUND_LOOKS[side],
      )}
      aria-label={label}
      aria-hidden={!isOpen || undefined}
      inert={!isOpen || undefined}
      onClick={onAct}
    >
      <span className="flex w-76 translate-x-(--along,0px) scale-84 justify-center transition-transform duration-fast ease-soft [--icon:1.375rem] group-data-armed/pane:scale-100">
        <UiIcon name={icon} />
      </span>
    </button>
  )
}
