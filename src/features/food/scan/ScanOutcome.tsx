'use client'
import type { ReactElement } from 'react'
import type { Where } from '@/components/food'
import { useApp } from '@/page/app/useApp'
import { MissingProduct } from './MissingProduct'
import type { Lookup } from './useBarcode'

interface ScanOutcomeProps {
  state: Lookup
  at: Where
  onAgain: () => void
  onRetry: (code: string) => void
}

// Nothing found, or the search did not work, and what can be done then.
export function ScanOutcome({ state, at, onAgain, onRetry }: ScanOutcomeProps): ReactElement | null {
  const { t } = useApp()
  if (state.kind === 'idle' || state.kind === 'looking') return null
  if (state.kind === 'missing') {
    return <MissingProduct {...state} at={at} onClose={onAgain} onRetry={() => onRetry(state.code)} />
  }
  const hasFailed = state.kind === 'failed'
  return (
    <div className="fnote" role="alert">
      <span>{hasFailed ? state.message : t('food.badCode')}</span>
      <button type="button" className="btn xs" onClick={hasFailed ? () => onRetry(state.code) : onAgain}>
        {t(hasFailed ? 'food.retry' : 'food.ok')}
      </button>
    </div>
  )
}
