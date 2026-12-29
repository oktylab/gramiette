'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { useBrowserT } from '@/page/app/useBrowserT'

export default function NotFound(): ReactElement {
  const t = useBrowserT()
  return (
    <main className="app">
      <div className="empty mt-[28vh]">
        <h1 className="mb-1 text-[1.375rem] font-semibold text-label">{t('notFound.title')}</h1>
        <p className="small">{t('notFound.text')}</p>
        <div className="mt-4">
          <Link href="/" className="btn primary sm">
            {t('notFound.cta')}
          </Link>
        </div>
      </div>
    </main>
  )
}
