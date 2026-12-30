import { type RefObject, useEffect } from 'react'
import { pageHistory } from '@/page/gestures/pages/PageHistory'
import { MARKED_MS } from './MarkedRow.const'

// An address with a # goes to that row and marks it for a moment. A step back does not: it lands where the page was left.
// It stands beside the rows, so that it looks for its row once they have come.
export function MarkedRow({ page }: { page: RefObject<HTMLDivElement | null> }): null {
  useEffect(() => {
    const row = pageHistory.last.kind === 'pop' ? '' : window.location.hash.slice(1)
    const element = row ? page.current?.querySelector(`#${CSS.escape(row)}`) : null
    if (!element) return undefined
    element.scrollIntoView({ block: 'center' })
    element.classList.add('you-found')
    const timer = setTimeout(() => element.classList.remove('you-found'), MARKED_MS)
    return () => clearTimeout(timer)
  }, [page])
  return null
}
