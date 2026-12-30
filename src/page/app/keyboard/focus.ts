import { type Browser, followsSystemText } from '@/page/app/look/textSize'
import { detectPlatform } from '@/page/app/start/platform'
import { Keyboard } from './Keyboard'

const TEXT_TYPES = ['text', 'search', 'email', 'url', 'tel', 'number', 'password']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stopIosFocusZoom(browser: Browser = window): boolean {
  const { document, navigator } = browser
  if (!followsSystemText(browser) && !detectPlatform(navigator).ios) return false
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
  const keyboard = new Keyboard()
  const check = (): void => {
    const field = document.activeElement
    if (keyboard.hasClosed(Keyboard.seenIn(view)) && isTextField(field)) field.blur()
  }
  check()
  view.addEventListener('resize', check)
  return () => view.removeEventListener('resize', check)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isTextField(element: Element | null): element is HTMLInputElement | HTMLTextAreaElement {
  return (
    element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && TEXT_TYPES.includes(element.type))
  )
}
