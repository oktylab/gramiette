import { type LookBrowser, followsSystemText } from '@/frontend/services/look/lookTextSize'
import { shellDetectPlatform } from '@/frontend/features/shell/utils/shellDetectPlatform'
import { LookKeyboard } from '@/frontend/services/look/LookKeyboard'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stopIosFocusZoom(browser: LookBrowser = window): boolean {
  const { document, navigator } = browser
  if (!followsSystemText(browser) && !shellDetectPlatform(navigator).ios) return false
  const isChanged = limitZoom(document)
  new browser.MutationObserver(() => limitZoom(document)).observe(document.head, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['content'],
  })
  return isChanged
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function limitZoom(page: Document): boolean {
  const tags = [...page.querySelectorAll('meta[name="viewport"]')]
  const unlimited = tags.filter((tag) => !tag.getAttribute('content')?.includes('maximum-scale'))
  for (const tag of unlimited) tag.setAttribute('content', `${tag.getAttribute('content') ?? ''}, maximum-scale=1`)
  return unlimited.length > 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function leaveWithKeyboard(): () => void {
  const view = window.visualViewport
  if (!view || !window.matchMedia('(pointer: coarse)').matches) return () => undefined
  const keyboard = new LookKeyboard()
  const check = (): void => {
    const field = document.activeElement
    if (keyboard.hasClosed(LookKeyboard.seenIn(view)) && isTextField(field)) field.blur()
  }
  check()
  view.addEventListener('resize', check)
  return () => view.removeEventListener('resize', check)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isTextField(element: Element | null): element is HTMLInputElement | HTMLTextAreaElement {
  const typed = ['text', 'search', 'email', 'url', 'tel', 'number', 'password']
  return element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && typed.includes(element.type))
}
