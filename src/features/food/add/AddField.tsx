'use client'
import Link from 'next/link'
import type { ReactElement, Ref } from 'react'
import { type FoodSearch, SearchField, type Where } from '@/components/food'
import { Icon } from '@/components/ui'
import { whereQuery } from '@/features/food/whereQuery'
import { useApp } from '@/page/app/useApp'
import { SearchFilters } from './filter/SearchFilters'

interface AddFieldProps {
  at: Where
  search: FoodSearch
  isSearching: boolean
  onOpen: () => void
  onLeave: () => void
  ref: Ref<HTMLInputElement>
}

export function AddField({ at, search, isSearching, onOpen, onLeave, ref }: AddFieldProps): ReactElement {
  const { t } = useApp()
  const isEmpty = !search.active && !isSearching
  const buttons = isEmpty ? (
    <Link className="iconbtn fsearch-b" href={`/scan?${whereQuery(at)}`} aria-label={t('food.scan')}>
      <Icon name="barcode" />
    </Link>
  ) : (
    <div className="fadd-end">
      {search.active && <SearchFilters search={search} />}
      {isSearching && (
        <button type="button" className="fadd-x" onClick={onLeave}>
          {t('food.cancel')}
        </button>
      )}
    </div>
  )
  return (
    <SearchField
      ref={ref}
      value={search.q}
      onChange={(words) => {
        onOpen()
        search.setQ(words)
      }}
      onOpen={onOpen}
      end={buttons}
    />
  )
}
