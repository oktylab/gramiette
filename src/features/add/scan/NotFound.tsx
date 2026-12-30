'use client'
import type { ReactElement } from 'react'
import { type Where, whereQuery } from '@/components/food/log/entry'
import { Row } from '@/components/ui'
import { openPage } from '@/page/address/openPage'
import { addFood } from '@/page/app/addFood'
import { useApp } from '@/page/app/useApp'
import { goHome } from '@/page/gestures/pages/goBack'
import type { Lookup } from './useScan'

interface NotFoundProps {
  state: Lookup
  at: Where
  onRetry: (code: string) => void
}

export function NotFound({ state, at, onRetry }: NotFoundProps): ReactElement | null {
  const { t } = useApp()
  if (state.kind === 'idle' || state.kind === 'looking') return null
  if (state.kind === 'unreadable') return <p className="code-why">{t('food.badCode')}</p>
  const { code } = state
  const isMissing = state.kind === 'missing' && !state.isOffline
  const why = state.kind === 'failed' ? state.message : t(isMissing ? 'food.notInDatabase' : 'food.noConnection')
  function searchByName(): void {
    addFood.open({ ...at, on: '/' })
    goHome(at.date)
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
          onClick={() => openPage(`/contribute?barcode=${code}&${whereQuery(at)}`)}
        />
        <Row icon="magnifier" title={t('food.byName')} chevron onClick={searchByName} />
      </div>
    </section>
  )
}
