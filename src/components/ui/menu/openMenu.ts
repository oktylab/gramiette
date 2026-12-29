import { reducedMotion } from '@/page/app/look/LessMotion'
import { holdPage } from '@/page/gestures/pages/holdPage'
import { openThings } from '@/page/gestures/pages/openThings'
import { leaveCopy } from '@/components/ui/message/leaveCopy'

const LEAVING_MS = 130

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Takes the focus and the Back button, holds the page still, and gives all of it back when the menu is gone.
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
