'use client'
import { type ReactElement, useState } from 'react'
import { type Item, SearchField, type SheetFood, sheetFoodFromFood } from '@/components/food'
import { Header, Menu, Sheet } from '@/components/ui'
import { FoodSheet } from '@/features/food'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { usePane } from '@/page/gestures/usePane'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { mealAt } from '@/rules/meals/mealTimes'
import { DeletedFoods } from './DeletedFoods'
import { ORDERS } from './ownItems'
import { OwnList } from './OwnList'
import { RecipePane } from './RecipePane'

// What the person made. Any other food is found where food is added.
export function LibraryScreen(): ReactElement {
  const { t, user } = useApp()
  const [query, setQuery] = useState('')
  const [order, setOrder] = useStoredChoice('app-library-order', ORDERS, 'new')
  const [food, setFood] = useState<SheetFood | null>(null)
  const [showsDeleted, setShowsDeleted] = useState(false)
  const pane = usePane((id) => `/recipes/${id}`)

  const open = (item: Item): void =>
    item.kind === 'recipe' ? pane.open(item.recipe.id) : setFood(sheetFoodFromFood(item.food))
  const menu = [
    ...ORDERS.map((name) => ({
      label: t(`library.order.${name}`),
      checked: name === order,
      onClick: () => setOrder(name),
    })),
    'line' as const,
    { label: t('library.deleted'), icon: 'trash', onClick: () => setShowsDeleted(true) },
  ]
  return (
    <>
      <Header title={t('library.title')} right={<Menu items={menu} label={t('common.more')} className="iconbtn" />} />
      <div className={pane.id ? 'lib-split' : undefined}>
        <div className="min-w-0">
          <SearchField still value={query} onChange={setQuery} placeholder={t('library.find')} />
          <OwnList query={query} order={order} chosenId={pane.id} onOpen={open} />
        </div>
        {pane.id && (
          <div className="lib-pane">
            <RecipePane key={pane.id} id={pane.id} onGone={pane.close} />
          </div>
        )}
      </div>
      <FoodSheet
        open={!!food}
        onClose={() => setFood(null)}
        food={food}
        date={localISO()}
        meal={mealAt(user.settings)}
      />
      <Sheet open={showsDeleted} onClose={() => setShowsDeleted(false)} title={t('library.deleted')}>
        <DeletedFoods />
      </Sheet>
    </>
  )
}
