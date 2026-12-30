'use client'
import type { ReactElement } from 'react'
import { Header, Waits } from '@/components/ui'
import { NewFood } from '@/features/add/contribute/NewFood'
import { StartedFood } from '@/features/add/contribute/StartedFood'
import { useQuery } from '@/page/address/useQuery'
import { useApp } from '@/page/app/useApp'

export function ContributeScreen(): ReactElement {
  const { t } = useApp()
  const params = useQuery()
  const [editId, soldId] = [params.get('edit'), params.get('sold')]
  const from = editId ?? params.get('copy') ?? soldId
  return (
    <>
      <Header title={t(editId ? 'food.edit' : 'food.create')} back={{ label: t('food.back'), to: '/' }} />
      <Waits name="contribute">
        {from ? (
          <StartedFood id={from} isEdited={!!editId} isSold={!!soldId} />
        ) : (
          <NewFood name={params.get('name') ?? ''} barcode={params.get('barcode') ?? ''} />
        )}
      </Waits>
    </>
  )
}
