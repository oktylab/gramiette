import type { ReactElement } from 'react'
import { EngineBoot } from './EngineBoot'

// Under the boot screen, which stays as long as this is here (BootGate).
export function Starting(): ReactElement {
  return (
    <div data-boot-wait aria-busy className="app">
      <EngineBoot />
    </div>
  )
}
