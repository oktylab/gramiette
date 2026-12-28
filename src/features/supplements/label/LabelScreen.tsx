'use client'
import { useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { ErrorBox, Header } from '@/components/ui'
import { supplements } from '@/contracts/supplements'
import { LIST } from '@/features/supplements/listAddress'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { blankLabel, labelOf } from './label'
import { LabelEditor } from './LabelEditor'

// A supplement copied from its label: one of the person's own to change, or a new one, with the code that was scanned.
export function LabelScreen(): ReactElement | null {
  const { t } = useApp()
  const query = useSearchParams()
  const id = query.get('edit')
  const compounds = useAnswer(supplements.compounds, {})
  const old = useAnswer(supplements.get, id ? { params: { id } } : null)
  const failed = [compounds, old].find(({ data, error }) => error && !data)
  if (failed?.error) {
    return (
      <>
        <Header title={t('supplements.fromLabel')} back={{ label: t('common.back'), to: LIST }} />
        <ErrorBox error={failed.error} onRetry={() => void failed.reload()} t={t} />
      </>
    )
  }
  if (!compounds.data || (id && !old.data)) return null
  const { items } = compounds.data
  const start = old.data ? labelOf(old.data.supplement, items) : blankLabel(query.get('barcode') ?? '')
  return <LabelEditor key={id ?? 'new'} id={id} compounds={items} start={start} />
}
