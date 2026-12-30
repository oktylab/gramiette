'use client'
import type { ReactElement } from 'react'
import { FoodPic } from '@/components/food/picture/FoodPic'
import type { SheetFood } from '@/components/food/item/sheetFood'
import { SourceMark } from '@/components/food/row/SourceMark'
import { useFavourites } from '@/components/food/item/useFavourites'
import { AllergenNote } from '@/components/food/facts/AllergenNote'
import { useRemoveEntry } from '@/components/food/log/useRemoveEntry'
import { Icon, Menu, type MenuItem, SheetActions } from '@/components/ui'
import { sourceOf } from '@/config/foodSources'
import { diaryEntries, type Entry, PackInput } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { openPage } from '@/page/address/openPage'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { FoodPhoto } from './FoodPhoto'

interface FoodHeadProps {
  food: SheetFood
  entry?: Entry
  onClose: () => void
  headingId?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodHead({ food, entry, onClose, headingId }: FoodHeadProps): ReactElement {
  const { t, user } = useApp()
  const favourites = useFavourites()
  const own = useOwnFoodMenu(food, !!entry, onClose)
  const items = [...own, ...useEntryMenu(food, entry, onClose)]
  const { foodId, source, imageUrl, icon } = food
  const isStarred = !!foodId && favourites.ids.has(foodId)
  const name = food.names?.[user.locale] ?? food.name
  const under = food.brand || sourceOf(source)?.name
  return (
    <div>
      <div className="flex items-start gap-3">
        {imageUrl ? <FoodPhoto src={imageUrl} icon={icon} name={name} /> : <FoodPic src={null} icon={icon} big />}
        <div className="min-w-0 flex-1 self-center">
          <h3 id={headingId} className="fhead-n">
            {name}
          </h3>
          {under && (
            <div className="small muted truncate">
              <SourceMark source={source} food={food} />
              {under}
            </div>
          )}
        </div>
        <SheetActions>
          {foodId && (
            <button
              type="button"
              className="iconbtn bare"
              aria-pressed={isStarred}
              aria-label={t('food.star')}
              onClick={() => favourites.toggle(foodId)}
            >
              <Icon name="star" fill={isStarred} />
            </button>
          )}
          {items.some(Boolean) && <Menu items={items} label={t('food.more')} />}
        </SheetActions>
      </div>
      <AllergenNote food={food} />
    </div>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useEntryMenu(food: SheetFood, entry: Entry | undefined, onClose: () => void): MenuItem[] {
  const { t } = useApp()
  const change = useChange()
  const removeEntry = useRemoveEntry()

  async function unpack({ id, name }: Entry): Promise<void> {
    const isUnpacked = await change({
      changed: diaryEntries,
      work: () => ask(diaryEntries.unpack, { params: { id } }),
      done: t('food.unpacked'),
      about: tidyName(name),
      icon: 'list',
      undo: ({ was, entries }) =>
        ask(diaryEntries.pack, { body: PackInput.parse({ was, entryIds: entries.map((made) => made.id) }) }),
    })
    if (isUnpacked) onClose()
  }
  function duplicate({ id }: Entry): void {
    onClose()
    void change({
      changed: diaryEntries,
      work: () => ask(diaryEntries.duplicate, { params: { id }, body: {} }),
    })
  }
  function remove(logged: Entry): void {
    onClose()
    void removeEntry(logged)
  }
  function openRecipe(): void {
    onClose()
    openPage(`/recipes/${food.recipeId}`)
  }

  return [
    !!food.recipeId && { label: t('food.openRecipe'), icon: 'bowl', onClick: openRecipe },
    !!food.recipeId &&
      !!entry?.recipeId && { label: t('food.unpack'), icon: 'list', onClick: () => void unpack(entry) },
    !!entry && { label: t('food.duplicate'), icon: 'copy', onClick: () => duplicate(entry) },
    !!entry && 'line',
    !!entry && { label: t('food.delete'), icon: 'trash', danger: true, onClick: () => remove(entry) },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useOwnFoodMenu(food: SheetFood, isLogged: boolean, onClose: () => void): MenuItem[] {
  const { t, user } = useApp()
  const change = useChange()
  const { foodId: id, name, source, createdBy } = food
  if (!id || source !== 'user' || createdBy !== user.id) return []

  function go(address: string): void {
    onClose()
    openPage(address)
  }
  function remove(foodId: string): void {
    onClose()
    void change({
      changed: foods,
      work: () => ask(foods.remove, { params: { id: foodId } }),
      done: t('common.deleted'),
      about: tidyName(name),
      icon: 'trash',
      undo: () => ask(foods.restore, { params: { id: foodId } }),
    })
  }
  return [
    { label: t('food.edit'), icon: 'pencil', onClick: () => go(`/contribute?edit=${id}`) },
    !isLogged && { label: t('common.duplicate'), icon: 'copy', onClick: () => go(`/contribute?copy=${id}`) },
    !isLogged && { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => remove(id) },
  ]
}
