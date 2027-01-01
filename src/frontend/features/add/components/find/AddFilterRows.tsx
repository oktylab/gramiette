import { useQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiRow, UiSelectRow, UiSwitch, UiPanel } from '@/frontend/components/ui'
import { FOOD_SEARCH } from '@/frontend/config/foods/foodSearch'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodFilters } from '@/frontend/utils/foods/foodFilters'
import { addCategoryName } from '@/frontend/features/add/utils/addCategoryName'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddFilterRowsProps {
  filters: FoodFilters
  onChange: (filters: FoodFilters) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddFilterRows({ filters, onChange }: AddFilterRowsProps): ReactElement {
  const { t, user } = useApp()
  const categories = useQuery(foodQueries.categories()).data?.items ?? []
  const hasAllergens = user.settings.allergens.length > 0
  return (
    <UiPanel>
      {FOOD_SEARCH.switches
        .filter((name) => name !== 'safe' || hasAllergens)
        .map((name) => {
          const label = t(`food.filter.${name}`)
          return (
            <UiRow key={name} title={label}>
              <UiSwitch
                isOn={filters[name]}
                onChange={(isOn) => onChange({ ...filters, [name]: isOn })}
                label={label}
              />
            </UiRow>
          )
        })}
      <UiSelectRow
        title={t('food.filter.category')}
        none={filters.category ?? ''}
        options={uiChoices(
          [
            { value: '', label: t('food.filter.all') },
            ...categories.map(({ name }) => ({ value: name, label: addCategoryName(t, name) })),
          ],
          filters.category ?? '',
          (category) => onChange({ ...filters, category: category || null }),
        )}
      />
    </UiPanel>
  )
}
