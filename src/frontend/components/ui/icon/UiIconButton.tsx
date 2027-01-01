import { cloneElement, type ReactElement, type ReactNode } from 'react'
import { UI_COUNT_LOOK, UI_ICON_BUTTON_LOOK, UI_ICON_BUTTON_LOOKS } from '@/frontend/config/ui/uiButtons'
import { UiIcon } from './UiIcon'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { UiButtonFrame } from '@/frontend/utils/ui/uiDressed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiIconButtonProps {
  icon?: string
  label: string
  look?: keyof typeof UI_ICON_BUTTON_LOOKS
  count?: number
  as?: UiButtonFrame
  isPressed?: boolean
  isExpanded?: boolean
  isOff?: boolean
  onClick?: () => void
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiIconButton(props: UiIconButtonProps): ReactElement {
  const { icon, label, look = 'bare', count = 0, onClick, children } = props
  const frame: UiButtonFrame = props.as ?? <button type="button" />
  const drawn = icon === 'plus' && look === 'bare' ? 'plus' : look
  const className = uiLooks(UI_ICON_BUTTON_LOOK, UI_ICON_BUTTON_LOOKS[drawn], frame.props.className)
  const state = {
    'aria-pressed': props.isPressed,
    'aria-label': label,
    'aria-expanded': props.isExpanded,
    'data-press': 'now',
  }
  return cloneElement(
    frame,
    { className, ...state, disabled: props.isOff, onClick },
    icon && <UiIcon name={icon} />,
    children,
    count > 0 && <b className={UI_COUNT_LOOK}>{count}</b>,
  )
}
