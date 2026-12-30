'use client'
import { type ReactElement, type ReactNode, useRef } from 'react'
import { Header, Waits } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { MarkedRow } from './MarkedRow'
import { pageHref, type PageId, PAGES } from './pageList'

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
