import type { ReactNode } from 'react'
import { categoryName } from '@/components/food/categoryName'
import { Row, SelectRow, Switch } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { FILTER_SWITCHES } from './foodFilters'
import type { FoodSearch } from './useFoodSearch'

export function FilterRows({ filters, setFilters }: Pick<FoodSearch, 'filters' | 'setFilters'>): ReactNode {
  const { t, user } = useApp()
  const categories = useAnswer(foods.categories, {}).data?.items ?? []
  const hasAllergens = user.settings.allergens.length > 0
  return (
    <div className="sect-b">
      {FILTER_SWITCHES.filter((name) => name !== 'safe' || hasAllergens).map((name) => {
        const label = t(`food.filter.${name}`)
        return (
          <Row key={name} title={label}>
            <Switch checked={filters[name]} onChange={(on) => setFilters({ ...filters, [name]: on })} label={label} />
          </Row>
        )
      })}
      <SelectRow
        title={t('food.filter.category')}
        value={filters.category ?? ''}
        onChange={(category) => setFilters({ ...filters, category: category || null })}
        options={[
          { value: '', label: t('food.filter.all') },
          ...categories.map(({ name }) => ({ value: name, label: categoryName(t, name) })),
        ]}
      />
    </div>
  )
}
