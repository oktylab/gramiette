import { type RefObject, useEffect } from 'react'
import { pageHistory } from '@/page/gestures/pages/PageHistory'

const MARKED_MS = 1600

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
