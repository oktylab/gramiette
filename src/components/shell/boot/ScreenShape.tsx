import type { ReactElement } from 'react'
import { Skeleton } from '@/components/ui'

// A heading and a card, before it is known what a screen shows.
export function ScreenShape(): ReactElement {
  return (
    <div className="pt-6">
      <Skeleton height={40} width="50%" gap={24} />
      <Skeleton height={180} gap={12} />
    </div>
  )
}
