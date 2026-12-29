import type { ReactElement } from 'react'
import { Skeleton } from '@/components/ui'
import { EngineBoot } from './EngineBoot'
import { ScreenShape } from './ScreenShape'

// Under the boot screen, which stays as long as this is here (BootGate).
export function Starting(): ReactElement {
  return (
    <div data-boot-wait aria-busy className="app">
      <ScreenShape />
      <Skeleton height={120} />
      <EngineBoot />
    </div>
  )
}
