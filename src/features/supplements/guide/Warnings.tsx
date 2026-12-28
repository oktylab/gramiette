'use client'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { SupplementWarning } from '@/contracts/supplementGuide'

interface WarningsProps {
  items: Pick<SupplementWarning, 'level' | 'text'>[] | undefined
}

export function Warnings({ items }: WarningsProps): ReactElement | null {
  if (!items?.length) return null
  return (
    <ul className="supp-warn">
      {items.map(({ level, text }) => (
        <li key={text} className={level === 'danger' ? 'danger' : undefined}>
          <Icon name={level === 'tip' ? 'info' : 'warning'} />
          {text}
        </li>
      ))}
    </ul>
  )
}
