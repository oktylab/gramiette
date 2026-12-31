import { type FocusEvent, type MouseEvent, type PointerEvent, useRef } from 'react'
import { selectUntouched } from '@/frontend/services/ui/uiLeaveField'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSelectOnTap {
  onPointerDown: (event: PointerEvent<HTMLInputElement>) => void
  onFocus: (event: FocusEvent<HTMLInputElement>) => void
  onClick: (event: MouseEvent<HTMLInputElement>) => void
  onBlur: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiSelectOnTap(): UiSelectOnTap {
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
