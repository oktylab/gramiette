import { leaveCopy } from '@/components/ui/message/leaveCopy'
import { reducedMotion } from '@/page/app/look/reducedMotion'
import { holdPage } from '@/page/gestures/pages/hold'
import { openThings } from '@/page/gestures/pages/openThings'

const MARGIN = 12

const GAP = 6

const LEAVING_MS = 130

interface Size {
  width: number
  height: number
}

type Anchor = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom' | 'width'>

export interface MenuPlace {
  left: number
  top: number
  transformOrigin: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function menuPlace(anchor: Anchor, menu: Size, screen: Size): MenuPlace {
  const isRight = anchor.left + anchor.width / 2 > screen.width / 2
  const wanted = isRight ? anchor.right - menu.width : anchor.left
  const isBelow = anchor.bottom + GAP + menu.height <= screen.height - MARGIN
  return {
    left: Math.max(MARGIN, Math.min(wanted, screen.width - menu.width - MARGIN)),
    top: isBelow ? anchor.bottom + GAP : Math.max(MARGIN, anchor.top - GAP - menu.height),
    transformOrigin: `${isBelow ? 'top' : 'bottom'} ${isRight ? 'right' : 'left'}`,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function openMenu(menu: HTMLElement, close: () => void): () => void {
  const before = document.activeElement
  menu.querySelector('button')?.focus({ preventScroll: true })
  const forget = openThings.add(close)
  const release = holdPage()
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      moveFocus(menu, event.key === 'ArrowDown' ? 1 : -1)
    }
  }
  document.addEventListener('keydown', onKey, true)
  window.addEventListener('resize', close)
  return () => {
    forget()
    release()
    document.removeEventListener('keydown', onKey, true)
    window.removeEventListener('resize', close)
    queueMicrotask(() => {
      if (!menu.isConnected && !reducedMotion()) leaveCopy(menu, LEAVING_MS)
    })
    if (before instanceof HTMLElement) before.focus({ preventScroll: true })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function moveFocus(menu: HTMLElement, by: 1 | -1): void {
  const buttons = [...menu.querySelectorAll('button')]
  const now = buttons.findIndex((button) => button === document.activeElement)
  buttons[(now + by + buttons.length) % buttons.length]?.focus()
}
