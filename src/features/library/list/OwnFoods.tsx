'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useEffect } from 'react'
import { SearchResults, useFoodSearch, useItems } from '@/components/food'
import { CreateRow, Empty } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { FoodRowOf } from './useFoodRow'

interface OwnFoodsProps {
  query: string
  rowOf: FoodRowOf
}

export function OwnFoods({ query, rowOf }: OwnFoodsProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const items = useItems()
  const search = useFoodSearch({ initial: query, own: false, filters: { mine: true } })
  const { setQ } = search
  useEffect(() => setQ(query), [query, setQ])
  const create = (): void => router.push('/contribute')
  if (query || search.waiting || search.items.length || search.error)
    return (
      <>
        {!query && search.items.length > 0 && <CreateRow title={t('library.newFood')} onClick={create} />}
        <SearchResults search={search} items={items} row={rowOf} />
      </>
    )
  const button = (
    <button type="button" className="btn primary" onClick={create}>
      {t('library.newFood')}
    </button>
  )
  return <Empty icon="apple" title={t('library.noOwn')} action={button} />
}
