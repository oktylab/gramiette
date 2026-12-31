import { type RefObject, useEffect } from 'react'
import { navigationPageHistory } from '@/frontend/services/navigation/NavigationPageHistory'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMarkedRowProps {
  page: RefObject<HTMLDivElement | null>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMarkedRow({ page }: YouMarkedRowProps): null {
  useEffect(() => {
    const row = navigationPageHistory.last.kind === 'pop' ? '' : window.location.hash.slice(1)
    const element = row ? page.current?.querySelector<HTMLElement>(`#${CSS.escape(row)}`) : null
    if (!element) return undefined
    element.scrollIntoView({ block: 'center' })
    element.dataset.found = ''
    const timer = setTimeout(() => delete element.dataset.found, 1600)
    return () => clearTimeout(timer)
  }, [page])
  return null
}
