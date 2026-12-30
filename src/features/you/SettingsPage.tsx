'use client'
import { type ReactElement, type ReactNode, useRef } from 'react'
import { Header, Waits } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { pageHref, type PageId, PAGES } from './addresses'
import { MarkedRow } from './MarkedRow'

// The title and the way back stand there at once. What is on the page may ask for data as it likes.
export function SettingsPage({ id, children }: { id: PageId; children: ReactNode }): ReactElement {
  const { t } = useApp()
  const page = useRef<HTMLDivElement>(null)
  const { title, up } = PAGES[id]
  return (
    <div ref={page} className="you-page">
      <Header title={t(title)} back={{ label: t('you.back'), to: up ? pageHref(up) : '/you' }} />
      <Waits name={`settings.${id}`}>
        {children}
        <MarkedRow page={page} />
      </Waits>
    </div>
  )
}
