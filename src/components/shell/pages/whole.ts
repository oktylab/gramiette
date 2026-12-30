import { type ComponentType, createElement, type ReactElement } from 'react'
import type { DrawScreen } from './ScreenTable'

export function whole(Screen: ComponentType): DrawScreen {
  return function drawWhole(): ReactElement {
    return createElement(Screen)
  }
}
