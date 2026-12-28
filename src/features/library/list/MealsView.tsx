'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { ItemRow, useItems } from '@/components/food'
import { CreateRow, Empty, ErrorBox, Menu } from '@/components/ui'
import { recipes } from '@/contracts/recipes'
import { savedMeals } from '@/contracts/savedMeals'
import { useMealMenu } from '@/features/library/meal/useMealMenu'
import { useRecipeMenu } from '@/features/library/recipe/useRecipeMenu'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import type { Chosen } from './chosen'
import { FilterButton } from './FilterButton'
import { keptMeals, keptThing, ORDERS, SHOWS } from './keptMeals'

interface MealsViewProps {
  query: string
  chosenId: string | null
  onOpen: (chosen: Chosen) => void
  onGone: (id: string) => void
}

export function MealsView({ query, chosenId, onOpen, onGone }: MealsViewProps): ReactElement | null {
  const { t } = useApp()
  const router = useRouter()
  const items = useItems()
  const recipeMenu = useRecipeMenu({ onGone })
  const mealMenu = useMealMenu({ onGone })
  const [show, setShow] = useStoredChoice('app-library-meals', SHOWS, 'all')
  const [order, setOrder] = useStoredChoice('app-library-meals-order', ORDERS, 'new')
  const recipeList = useAnswer(recipes.list, {})
  const mealList = useAnswer(savedMeals.list, {})
  const failed = [recipeList, mealList].find(({ error, data }) => error && !data)
  if (failed?.error) return <ErrorBox error={failed.error} onRetry={() => void failed.reload()} t={t} />
  if (!recipeList.data || !mealList.data) return null

  const lists = { recipes: recipeList.data.items, meals: mealList.data.items }
  const write = (): void => router.push('/recipes/new')
  if (!lists.recipes.length && !lists.meals.length) {
    const button = (
      <button type="button" className="btn primary" onClick={write}>
        {t('library.newMeal')}
      </button>
    )
    return <Empty icon="bowl" title={t('library.noMeals')} action={button} />
  }
  const kept = keptMeals(lists, { show, order, query })
  return (
    <>
      <FilterButton
        label={t(`library.show.${show}`)}
        items={[
          ...SHOWS.map((name) => ({
            label: t(`library.show.${name}`),
            checked: name === show,
            onClick: () => setShow(name),
          })),
          'line',
          ...ORDERS.map((name) => ({
            label: t(`library.order.${name}`),
            checked: name === order,
            onClick: () => setOrder(name),
          })),
        ]}
      />
      {!query && <CreateRow title={t('library.newMeal')} onClick={write} />}
      {!kept.length && <Empty icon="magnifier" title={t('library.nothing')} />}
      {kept.length > 0 && (
        <div className="sect-b">
          {kept.map((item) => {
            const { id } = keptThing(item)
            const menu = item.kind === 'recipe' ? recipeMenu(item.recipe) : mealMenu(item.meal)
            return (
              <div key={id} className={id === chosenId ? 'lib-row lib-chosen' : 'lib-row'}>
                <ItemRow
                  item={item}
                  items={items}
                  onOpen={() => onOpen({ kind: item.kind, id })}
                  end={<Menu items={menu} label={t('library.more')} />}
                />
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
