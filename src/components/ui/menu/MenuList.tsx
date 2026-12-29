'use client'
import { type ReactPortal, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MenuEntry, type MenuItem } from './MenuEntry'
import { menuPlace, type MenuPlace } from './menuPlace'
import { openMenu } from './openMenu'

interface MenuListProps {
  anchor: DOMRect
  items: MenuItem[]
  onClose: () => void
  label: string
}

export function MenuList({ anchor, items, onClose, label }: MenuListProps): ReactPortal {
  const list = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<MenuPlace | null>(null)
  const close = useEffectEvent(onClose)

  useLayoutEffect(() => {
    const el = list.current
    if (!el) return
    const menu = { width: el.offsetWidth, height: el.offsetHeight }
    setPlace(menuPlace(anchor, menu, { width: window.innerWidth, height: window.innerHeight }))
  }, [anchor])

  useEffect(() => (list.current ? openMenu(list.current, () => close()) : undefined), [])

  return createPortal(
    <>
      <div className="menu-back" onClick={onClose} onTouchMove={onClose} />
      <div
        ref={list}
        role="menu"
        aria-label={label}
        className="menu"
        style={place ? { ...place } : { visibility: 'hidden', left: 0, top: 0 }}
      >
        {items.map((item, at) => {
          if (!item) return null
          return item === 'line' ? <hr key={at} /> : <MenuEntry key={at} action={item} onClose={onClose} />
        })}
      </div>
    </>,
    document.body,
  )
}
