import type { ReactElement } from 'react'
import { EngineBoot } from './EngineBoot'

export function Starting(): ReactElement {
  return (
    <div data-boot-wait aria-busy className="app">
      <EngineBoot />
    </div>
  )
}
