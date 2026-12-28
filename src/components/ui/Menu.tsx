'use client'
import { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import type { MenuItem } from './MenuEntry'
import { MenuList } from './MenuList'

// until a page that slides in stands still
const ARRIVED_MS = 450

interface MenuProps {
  items: MenuItem[]
  label: string
  icon?: string
  className?: string
  children?: ReactNode
  /** opens by itself, for an address that leads to something in the menu */
  opened?: boolean
}

export function Menu({
  items,
  label,
  icon = 'more',
  className = 'iconbtn bare',
  children,
  opened = false,
}: MenuProps): ReactElement {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!opened) return
    const timer = window.setTimeout(() => setAnchor(button.current?.getBoundingClientRect() ?? null), ARRIVED_MS)
    return () => window.clearTimeout(timer)
  }, [opened])
  return (
    <>
      <button
        ref={button}
        type="button"
        className={className}
        aria-label={children ? undefined : label}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(event) => {
          event.stopPropagation()
          setAnchor(event.currentTarget.getBoundingClientRect())
        }}
      >
        {children ?? <Icon name={icon} />}
      </button>
      {anchor && <MenuList anchor={anchor} items={items} label={label} onClose={() => setAnchor(null)} />}
    </>
  )
}
