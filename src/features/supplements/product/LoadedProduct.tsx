'use client'
import type { ReactElement } from 'react'
import { ErrorBox, Header } from '@/components/ui'
import { stack } from '@/contracts/stack'
import { supplements } from '@/contracts/supplements'
import { LIST } from '@/features/supplements/listAddress'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { ProductView } from './ProductView'

interface LoadedProductProps {
  id: string
  /** what is logged goes to this day */
  date: string
  isPane: boolean
  onGone: () => void
}

export function LoadedProduct({ id, date, isPane, onGone }: LoadedProductProps): ReactElement | null {
  const { t } = useApp()
  const product = useAnswer(supplements.get, { params: { id } })
  const lines = useAnswer(stack.list, { query: { date } })
  const failed = [product, lines].find(({ data, error }) => error && !data)
  if (failed?.error) {
    return (
      <>
        {!isPane && <Header title={t('supplements.one')} back={{ label: t('common.back'), to: LIST }} />}
        <ErrorBox error={failed.error} onRetry={() => void failed.reload()} t={t} />
      </>
    )
  }
  if (!product.data || !lines.data) return null
  const { supplement } = product.data
  return <ProductView supplement={supplement} stack={lines.data.items} date={date} isPane={isPane} onGone={onGone} />
}
