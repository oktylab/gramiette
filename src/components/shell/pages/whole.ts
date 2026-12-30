import { type ComponentType, createElement, type ReactElement } from 'react'
import type { DrawScreen } from './ScreenTable'

// A screen that needs nothing from its address.
export function whole(Screen: ComponentType): DrawScreen {
  return function drawWhole(): ReactElement {
    return createElement(Screen)
  }
}
