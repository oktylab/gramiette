import { type ReactPortal, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { uiOpenMenu } from '@/frontend/services/ui/uiOpenMenu'
import { uiMenuPlace, type UiMenuPlace } from '@/frontend/utils/ui/uiMenuPlace'
import type { UiMenuItem } from '@/frontend/utils/ui/uiParts'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UiMenuEntry } from './UiMenuEntry'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiMenuListProps {
  anchor: DOMRect
  items: UiMenuItem[]
  onClose: () => void
  label: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiMenuList({ anchor, items, onClose, label }: UiMenuListProps): ReactPortal {
  const list = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<UiMenuPlace | null>(null)
  const close = useEffectEvent(onClose)

  useLayoutEffect(() => {
    const el = list.current
    if (!el) return
    const menu = { width: el.offsetWidth, height: el.offsetHeight }
    setPlace(uiMenuPlace(anchor, menu, { width: window.innerWidth, height: window.innerHeight }))
  }, [anchor])

  useEffect(() => (list.current ? uiOpenMenu(list.current, () => close()) : undefined), [])

  return createPortal(
    <>
      <div aria-hidden className="fixed inset-0 z-70 touch-none" onClick={onClose} onTouchMove={onClose} />
      <div
        ref={list}
        role="menu"
        data-appears=""
        aria-label={label}
        className={uiLooks(
          'fixed z-71 max-h-[70dvh] max-w-[min(300px,calc(100vw-24px))] min-w-210 animate-menu overflow-y-auto rounded-[calc(var(--radius-control)+6px)] bg-float p-6 shadow-float data-closing:animate-menu-out',
          !place && 'invisible top-0 left-0',
        )}
        style={{ ...place }}
      >
        {items.map((item, at) => {
          if (!item) return null
          return item === 'line' ? (
            <hr key={at} className="mx-14 my-6 h-1 border-0 bg-hairline" />
          ) : (
            <UiMenuEntry key={at} action={item} onClose={onClose} />
          )
        })}
      </div>
    </>,
    document.body,
  )
}
