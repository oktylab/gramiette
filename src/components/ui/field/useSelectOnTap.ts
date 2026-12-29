import { type FocusEvent, type MouseEvent, type PointerEvent, useRef } from 'react'
import { selectUntouched } from './selectUntouched'

interface SelectOnTap {
  onPointerDown: (event: PointerEvent<HTMLInputElement>) => void
  onFocus: (event: FocusEvent<HTMLInputElement>) => void
  onClick: (event: MouseEvent<HTMLInputElement>) => void
  onBlur: () => void
}

// The tap that gives the focus also places the caret when it ends, which would undo the selection, so it is made again on
// the click that follows. Only for that tap: after Tab, a later click places the caret as usual.
export function useSelectOnTap(): SelectOnTap {
  const isPressed = useRef(false)
  const isFresh = useRef(false)
  return {
    onPointerDown: ({ currentTarget }) => {
      isPressed.current = document.activeElement !== currentTarget
    },
    onFocus: ({ currentTarget }) => {
      isFresh.current = isPressed.current
      isPressed.current = false
      selectUntouched(currentTarget)
    },
    onClick: ({ currentTarget }) => {
      if (!isFresh.current) return
      isFresh.current = false
      currentTarget.select()
    },
    onBlur: () => {
      isFresh.current = false
    },
  }
}
