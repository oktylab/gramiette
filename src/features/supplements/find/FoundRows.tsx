'use client'
import type { ReactElement } from 'react'
import { Row } from '@/components/ui'

interface FoundRowsProps {
  items: { id: string; name: string; about: string | undefined }[] | undefined
  onPick: (id: string) => void
}

export function FoundRows({ items, onPick }: FoundRowsProps): ReactElement | null {
  if (!items?.length) return null
  return (
    <div className="sect-b">
      {items.map(({ id, name, about }) => (
        <Row
          key={id}
          title={<span className="clamp">{name}</span>}
          subtitle={about}
          chevron
          onClick={() => onPick(id)}
        />
      ))}
    </div>
  )
}
