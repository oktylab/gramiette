import { useSuspenseQueries } from '@tanstack/react-query'
import { type ReactElement, useMemo } from 'react'
import { FoodItemRow } from '@/frontend/components/foods/row/FoodItemRow'
import { UiEmpty, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { FoodWhere } from '@/frontend/utils/foods/foodEntry'
import type { AddRow } from '@/frontend/features/add/utils/addRow'
import { addQuickItems } from '@/frontend/features/add/utils/addQuickItems'
import { AddCompanions } from './AddCompanions'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddRecentListProps {
  at: FoodWhere
  items: FoodItems
  row: AddRow
  onFood: (id: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddRecentList({ at, items, row, onFood }: AddRecentListProps): ReactElement {
  const { t } = useApp()
  const { meal } = at
  const today = clockCalendar.localISO()
  const [{ data: recent }, { data: often }, { data: own }] = useSuspenseQueries({
    queries: [diaryQueries.recentFoods(), diaryQueries.frequentFoods({ today, meal }), foodQueries.own()],
  })
  const listed = useMemo(
    () => addQuickItems({ recent: recent.items, often: often.items, own: own.items }, meal),
    [recent, often, own, meal],
  )
  if (!listed.length) return <UiEmpty icon="bowl" title={t('food.noRecent')} />
  return (
    <UiPanel>
      <AddCompanions at={at} onFood={onFood} />
      {listed.map((item) => (
        <FoodItemRow key={item.id} item={item} items={items} {...row(item)} />
      ))}
    </UiPanel>
  )
}
