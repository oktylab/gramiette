'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import type { Where } from '@/components/food'
import { Row } from '@/components/ui'
import { whereQuery } from '@/features/food/whereQuery'
import { addFood } from '@/page/app/add/addFood'
import { useApp } from '@/page/app/useApp'
import { goHome } from '@/page/gestures/pages/goHome'
import type { Lookup } from './useBarcode'

interface NotFoundProps {
  state: Lookup
  at: Where
  onRetry: (code: string) => void
}

// Why there is no food for the code, and the ways on, right under it.
export function NotFound({ state, at, onRetry }: NotFoundProps): ReactElement | null {
  const { t } = useApp()
  const router = useRouter()
  if (state.kind === 'idle' || state.kind === 'looking') return null
  if (state.kind === 'unreadable') return <p className="code-why">{t('food.badCode')}</p>
  const { code } = state
  const isMissing = state.kind === 'missing' && !state.isOffline
  const why = state.kind === 'failed' ? state.message : t(isMissing ? 'food.notInDatabase' : 'food.noConnection')
  function searchByName(): void {
    addFood.open({ ...at, on: '/' })
    goHome(router, at.date)
  }
  return (
    <section role="status">
      <p className="code-why">{why}</p>
      <div className="sect-b">
        {!isMissing && <Row icon="barcode" title={t('food.retry')} onClick={() => onRetry(code)} />}
        <Row
          icon="plus"
          title={t('food.create')}
          chevron
          onClick={() => router.push(`/contribute?barcode=${code}&${whereQuery(at)}`)}
        />
        <Row icon="magnifier" title={t('food.byName')} chevron onClick={searchByName} />
      </div>
    </section>
  )
}
