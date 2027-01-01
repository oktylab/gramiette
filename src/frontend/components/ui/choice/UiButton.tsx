import { cloneElement, type ReactElement, type ReactNode } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { UiPageLink } from '@/frontend/components/ui/page/UiPageLink'
import { UI_BUTTON_LOOK, UI_BUTTON_LOOKS, UI_BUTTON_SIZE_LOOKS } from '@/frontend/config/ui/uiButtons'
import { UI_SPACE_LOOKS } from '@/frontend/config/ui/ui'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { UiButtonFrame } from '@/frontend/utils/ui/uiDressed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiButtonProps {
  look?: keyof typeof UI_BUTTON_LOOKS
  size?: keyof typeof UI_BUTTON_SIZE_LOOKS
  space?: keyof typeof UI_SPACE_LOOKS
  icon?: string | undefined
  label?: string
  href?: string
  as?: UiButtonFrame
  isOff?: boolean | undefined
  onClick?: (() => void) | undefined
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiButton(props: UiButtonProps): ReactElement {
  const { look = 'plain', size = 'large', space, icon, label, href, as, isOff, onClick, children } = props
  const button: UiButtonFrame = href ? <UiPageLink href={href} /> : <button type={onClick && 'button'} />
  const frame = as ?? button
  const looks = [
    UI_BUTTON_SIZE_LOOKS[size],
    UI_BUTTON_LOOKS[look],
    space && UI_SPACE_LOOKS[space],
    frame.props.className,
  ]
  const press = { 'data-press': 'now' }
  return cloneElement(
    frame,
    { className: uiLooks(UI_BUTTON_LOOK, ...looks), ...press, disabled: isOff, 'aria-label': label, onClick },
    icon && <UiIcon name={icon} />,
    children,
  )
}
