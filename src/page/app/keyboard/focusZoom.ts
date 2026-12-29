import { detectPlatform } from '@/page/app/start/platform'
import { type Browser, followsSystemText } from '@/page/app/look/textSize'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// iOS zooms the page in when a small text field gets the focus, and leaves it zoomed. The limit stops that, and Safari
// still lets people zoom by hand. Elsewhere nothing changes, because there it would forbid zooming.
export function stopIosFocusZoom(browser: Browser = window): boolean {
  const { document, navigator } = browser
  if (!followsSystemText(browser) && !detectPlatform(navigator).ios) return false
  const isChanged = limitZoom(document)
  // React does not know the tag once it was changed and adds its own beside it, and iOS goes by the last one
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
