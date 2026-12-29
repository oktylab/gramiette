'use client'
import { useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { ErrorBox, Header, Skeleton } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { FoodEditor } from './FoodEditor'
import { draftAsSold, draftOf, EMPTY_DRAFT } from './foodDraft'
import { EDITOR_HEIGHT } from './ContributeScreen.const'

// A food of one's own. ?edit= changes one, ?copy= starts from any food, ?sold= from the powder of one that states only its
// drink, ?barcode= and ?name= come from a scan or a search.
export function ContributeScreen(): ReactElement {
  const { t, user } = useApp()
  const params = useSearchParams()
  const editId = params.get('edit')
  const soldId = params.get('sold')
  const from = editId ?? params.get('copy') ?? soldId
  const { data, error, reload } = useAnswer(foods.get, from ? { params: { id: from } } : null)
  const header = <Header title={t(editId ? 'food.edit' : 'food.create')} back={{ label: t('food.back'), to: '/' }} />
  if (from && !data) {
    return (
      <>
        {header}
        {error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={EDITOR_HEIGHT} />}
      </>
    )
  }
  const start = soldId ? draftAsSold : draftOf
  const typed = { ...EMPTY_DRAFT, name: params.get('name') ?? '', barcode: params.get('barcode') ?? '' }
  return (
    <>
      {header}
      <FoodEditor
        first={data ? start(data.food, user.energyUnit === 'kj') : typed}
        purpose={{ editId, copyOf: editId ? null : from }}
      />
    </>
  )
}
