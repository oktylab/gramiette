import { LOG_PAGE } from '@/frontend/config/log'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function logTouched(target: EventTarget | null): string {
  if (!(target instanceof Element)) return 'page'
  const one = target.closest(LOG_PAGE.controls)
  if (!one) return target.localName
  const label = one.getAttribute('aria-label') ?? labelled(one) ?? (one.matches('[role=dialog]') ? '' : one.textContent)
  const said = label.replaceAll(/\s+/g, ' ').trim().slice(0, LOG_PAGE.nameLetters)
  return [one.getAttribute('role') ?? one.localName, said].filter(Boolean).join(' ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function labelled(one: Element): string | null {
  const by = one.getAttribute('aria-labelledby')
  const label = by
    ? document.getElementById(by)?.textContent
    : one instanceof HTMLInputElement && one.labels?.[0]?.textContent
  return label || null
}
