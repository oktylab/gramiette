'use client'
import { type ReactElement, type ReactNode, useState } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import type { MenuItem } from './MenuEntry'
import { MenuList } from './MenuList'

interface MenuProps {
  items: MenuItem[]
  label: string
  icon?: string
  className?: string
  children?: ReactNode
}

export function Menu({ items, label, icon = 'more', className = 'iconbtn bare', children }: MenuProps): ReactElement {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  return (
    <>
      <button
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
