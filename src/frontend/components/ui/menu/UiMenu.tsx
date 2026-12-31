import { cloneElement, type MouseEvent, type ReactElement, type ReactNode, useState } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { UI_MENU_AT_ONCE, UI_MENU_LOOKS } from '@/frontend/config/ui/ui'
import type { UiMenuItem } from '@/frontend/utils/ui/uiParts'
import { UiMenuList } from './UiMenuList'
import { uiDressed, type UiFrame } from '@/frontend/utils/ui/uiDressed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiMenuProps {
  items: UiMenuItem[]
  label: string
  icon?: string
  look?: keyof typeof UI_MENU_LOOKS
  as?: UiFrame
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiMenu({
  items,
  label,
  icon = 'more',
  look = 'bare',
  as = <button type="button" />,
  children,
}: UiMenuProps): ReactElement {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const press = { 'data-press': UI_MENU_AT_ONCE.includes(look) ? 'now' : undefined }
  return (
    <>
      {cloneElement(uiDressed(as, UI_MENU_LOOKS[look], children ?? <UiIcon name={icon} />), {
        'aria-label': children ? undefined : label,
        'aria-haspopup': 'menu',
        'aria-expanded': !!anchor,
        ...press,
        onClick: (event: MouseEvent<HTMLElement>) => {
          event.stopPropagation()
          setAnchor(event.currentTarget.getBoundingClientRect())
        },
      })}
      {anchor && <UiMenuList anchor={anchor} items={items} label={label} onClose={() => setAnchor(null)} />}
    </>
  )
}
