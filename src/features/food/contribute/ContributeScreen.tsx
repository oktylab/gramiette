'use client'
import type { ReactElement } from 'react'
import { Header, Waits } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { NewFood } from './NewFood'
import { StartedFood } from './StartedFood'
import { useQuery } from '@/page/address/useQuery'

// A food of one's own. ?edit= changes one, ?copy= starts from any food, ?sold= from the powder of one that states only its
// drink, ?barcode= and ?name= come from a scan or a search.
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
