'use client'
import { type ReactElement, type ReactNode, useMemo } from 'react'
import { itemId, ItemRow, type Items, type Where } from '@/components/food'
import { Empty, ErrorBox } from '@/components/ui'
import type { Order } from '@/config/settings/food'
import { habits } from '@/contracts/habits'
import { recipes } from '@/contracts/recipes'
import { savedMeals } from '@/contracts/savedMeals'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { Companions } from './Companions'
import { quickItems } from './quickItems'
import type { AddRow } from './addRow'

interface RecentListProps {
  order: Order
  at: Where
  items: Items
  row: AddRow
  isChoosing: boolean
  /** the first row */
  first: ReactNode
  /** opens a food known only by its id */
  onFood: (id: string) => void
}

// What is quick to reach before searching.
export function RecentList({ order, at, items, row, isChoosing, first, onFood }: RecentListProps): ReactElement | null {
  const { t } = useApp()
  const { meal } = at
  const today = localISO()
  const recent = useAnswer(habits.recent, {})
  const frequent = { query: { today, meal: order === 'meal' ? meal : undefined } }
  const often = useAnswer(habits.frequent, order === 'latest' ? null : frequent).data?.items
  const recipeList = useAnswer(recipes.list, {}).data?.items
  const mealList = useAnswer(savedMeals.list, {}).data?.items

  const listed = useMemo(() => {
    if (!recent.data || (order !== 'latest' && !often)) return null
    const used = { recent: recent.data.items, often: often ?? [], meals: mealList ?? [], recipes: recipeList ?? [] }
    return quickItems(used, order, meal)
  }, [recent.data, often, recipeList, mealList, order, meal])

  if (!listed) {
    return recent.error ? <ErrorBox error={recent.error} onRetry={() => void recent.reload()} t={t} /> : null
  }
  return (
    <div className="grid gap-[var(--gap)]">
      <div className="sect-b">
        {first}
        {!isChoosing && <Companions at={at} onFood={onFood} />}
        {listed.map((item) => (
          <ItemRow key={item.kind + itemId(item)} item={item} items={items} {...row(item)} />
        ))}
      </div>
      {!listed.length && <Empty icon="bowl" title={t('food.noRecent')} />}
    </div>
  )
}
