import { type ReactNode, useState } from 'react'
import { Icon, Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { FilterRows } from './FilterRows'
import { FILTER_SWITCHES, NO_FILTERS } from './foodFilters'
import type { FoodSearch } from './useFoodSearch'

// One button with the number of filters that are on, and the sheet it opens.
export function SearchFilters({ search }: { search: FoodSearch }): ReactNode {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const { filters, setFilters } = search
  const active = FILTER_SWITCHES.filter((name) => filters[name]).length + (filters.category ? 1 : 0)
  const clear = (
    <button type="button" className="btn plain xs" onClick={() => setFilters({ ...NO_FILTERS, mine: filters.mine })}>
      {t('food.clear')}
    </button>
  )
  return (
    <>
      <button
        type="button"
        className="iconbtn fsearch-b"
        aria-label={t('food.filters')}
        onClick={() => setIsOpen(true)}
      >
        <Icon name="filter" />
        {active > 0 && <b className="fsearch-n num">{active}</b>}
      </button>
      <Sheet open={isOpen} onClose={() => setIsOpen(false)} title={t('food.filters')} action={active > 0 && clear}>
        <FilterRows filters={filters} setFilters={setFilters} />
      </Sheet>
    </>
  )
}
