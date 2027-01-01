import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { navigationPageHold } from '@/frontend/services/navigation/NavigationPageHold'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import { uiLeaveCopy } from './uiLeaveCopy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function uiOpenMenu(menu: HTMLElement, close: () => void): () => void {
  const before = document.activeElement
  menu.querySelector('button')?.focus({ preventScroll: true })
  const forget = navigationLayers.add(close)
  const release = navigationPageHold.hold()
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
      if (!menu.isConnected && !reducedMotion()) uiLeaveCopy(menu, 130)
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
