import { type ReactElement, useState } from 'react'
import { UiIconButton, UiSheet, UiButton } from '@/frontend/components/ui'
import { FOOD_SEARCH } from '@/frontend/config/foods/foodSearch'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import { AddFilterRows } from './AddFilterRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddSearchFiltersProps {
  search: FoodSearch
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddSearchFilters({ search: { filters, setFilters } }: AddSearchFiltersProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const { switches, noFilters } = FOOD_SEARCH
  const active = switches.filter((name) => filters[name]).length + (filters.category ? 1 : 0)
  const clear = (
    <UiButton look="bare" size="small" onClick={() => setFilters({ ...noFilters, mine: filters.mine })}>
      {t('food.clear')}
    </UiButton>
  )
  return (
    <>
      <UiIconButton
        look="search"
        icon="filter"
        label={t('food.filters')}
        count={active}
        onClick={() => setIsOpen(true)}
      />
      <UiSheet isOpen={isOpen} onClose={() => setIsOpen(false)} title={t('food.filters')} action={active > 0 && clear}>
        <AddFilterRows filters={filters} onChange={setFilters} />
      </UiSheet>
    </>
  )
}
