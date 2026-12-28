'use client'
import type { ReactElement } from 'react'
import { Icon, Menu, type MenuItem } from '@/components/ui'

export function FilterButton({ label, items }: { label: string; items: MenuItem[] }): ReactElement {
  return (
    <div className="lib-filter">
      <Menu items={items} label={label} className="chip">
        {label}
        <Icon name="chevronDown" />
      </Menu>
    </div>
  )
}
