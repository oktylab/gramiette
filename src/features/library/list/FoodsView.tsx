'use client'
import { type ReactElement, useState } from 'react'
import { type SheetFood, sheetFoodFromFood } from '@/components/food'
import { FoodSheet } from '@/features/food'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { mealAt } from '@/rules/meals/mealTimes'
import { CategoryFoods } from './CategoryFoods'
import { DeletedFoods } from './DeletedFoods'
import { FilterButton } from './FilterButton'
import { FoodCategories } from './FoodCategories'
import { OwnFoods } from './OwnFoods'
import { useFoodRow } from './useFoodRow'

const SHOWS = ['mine', 'categories', 'deleted'] as const

// Favourites, the latest and any other food are found where food is added. A search here looks through one's own.
export function FoodsView({ query }: { query: string }): ReactElement {
  const { t, user } = useApp()
  const [chosenShow, setShow] = useStoredChoice('app-library-foods', SHOWS, 'mine')
  const [category, setCategory] = useState<string | null>(null)
  const [opened, setOpened] = useState<SheetFood | null>(null)
  const rowOf = useFoodRow((food) => setOpened(sheetFoodFromFood(food)))
  const show = query ? 'mine' : chosenShow

  const filters = SHOWS.map((name) => ({
    label: t(`library.show.${name}`),
    checked: name === chosenShow,
    onClick: () => {
      setShow(name)
      setCategory(null)
    },
  }))
  return (
    <>
      {!query && <FilterButton label={t(`library.show.${chosenShow}`)} items={filters} />}
      {show === 'mine' && <OwnFoods query={query} rowOf={rowOf} />}
      {show === 'deleted' && <DeletedFoods />}
      {show === 'categories' && !category && <FoodCategories onChoose={setCategory} />}
      {show === 'categories' && category && (
        <CategoryFoods key={category} category={category} rowOf={rowOf} onLeave={() => setCategory(null)} />
      )}
      <FoodSheet
        open={!!opened}
        onClose={() => setOpened(null)}
        food={opened}
        date={localISO()}
        meal={mealAt(user.settings)}
      />
    </>
  )
}
