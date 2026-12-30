'use client'
import { type ReactElement, type ReactNode, useMemo } from 'react'
import { itemId } from '@/components/food/item/item'
import { ItemRow } from '@/components/food/row/ItemRow'
import type { Items } from '@/components/food/item/useItems'
import type { Where } from '@/components/food/log/entry'
import { Empty } from '@/components/ui'
import { habits } from '@/contracts/habits'
import { recipes } from '@/contracts/recipes'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import type { AddRow } from './addRow'
import { Companions } from './Companions'
import { quickItems } from './quickItems'

interface RecentListProps {
  at: Where
  items: Items
  row: AddRow
  first: ReactNode
  onFood: (id: string) => void
}

export function RecentList({ at, items, row, first, onFood }: RecentListProps): ReactElement {
  const { t } = useApp()
  const { meal } = at
  const { items: recent } = useData(habits.recent, {})
  const { items: often } = useData(habits.frequent, { query: { today: localISO(), meal } })
  const { items: cooked } = useData(recipes.list, {})
  const listed = useMemo(() => quickItems({ recent, often, recipes: cooked }, meal), [recent, often, cooked, meal])
  return (
    <div className="grid gap-[var(--gap)]">
      <div className="sect-b">
        {first}
        <Companions at={at} onFood={onFood} />
        {listed.map((item) => (
          <ItemRow key={item.kind + itemId(item)} item={item} items={items} {...row(item)} />
        ))}
      </div>
      {!listed.length && <Empty icon="bowl" title={t('food.noRecent')} />}
    </div>
  )
}
