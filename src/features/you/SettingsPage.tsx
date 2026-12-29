'use client'
import { type ReactElement, type ReactNode, useEffect, useRef } from 'react'
import { Header } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { pageHistory } from '@/page/gestures/pages/PageHistory'
import { pageHref, type PageId, PAGES } from './addresses'
import { MARKED_MS } from './SettingsPage.const'

// An address with a # goes to that row and marks it for a moment. A step back does not: it lands where the page was left.
export function SettingsPage({ id, children }: { id: PageId; children: ReactNode }): ReactElement {
  const { t } = useApp()
  const page = useRef<HTMLDivElement>(null)
  const { title, up } = PAGES[id]

  useEffect(() => {
    const row = pageHistory.last.kind === 'pop' ? '' : window.location.hash.slice(1)
    const element = row ? page.current?.querySelector(`#${CSS.escape(row)}`) : null
    if (!element) return undefined
    element.scrollIntoView({ block: 'center' })
    element.classList.add('you-found')
    const timer = setTimeout(() => element.classList.remove('you-found'), MARKED_MS)
    return () => clearTimeout(timer)
  }, [id])

  return (
    <div ref={page} className="you-page">
      <Header title={t(title)} back={{ label: t('you.back'), to: up ? pageHref(up) : '/you' }} />
      {children}
    </div>
  )
}
