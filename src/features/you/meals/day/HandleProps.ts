import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'

// What a border or a grip needs to be moved with a finger or with the arrow keys.
export interface HandleProps {
  'data-noswipe': true
  onPointerDown: (event: PointerEvent) => void
  onPointerMove: (event: PointerEvent) => void
  onPointerUp: () => void
  onPointerCancel: () => void
  onClick: (event: MouseEvent) => void
  onKeyDown: (event: KeyboardEvent) => void
}
