'use client'
import type { ReactElement } from 'react'
import { type SheetFood, FoodPic, SourceMark, useFavourites } from '@/components/food'
import { Icon, Menu } from '@/components/ui'
import { sourceOf } from '@/config/foodSources'
import type { Entry } from '@/contracts/diaryEntries'
import { useApp } from '@/page/app/useApp'
import { AllergenNote } from './facts/AllergenNote'
import { FoodPhoto } from './FoodPhoto'
import { useEntryMenu } from './useEntryMenu'
import { useOwnFoodMenu } from './useOwnFoodMenu'

interface FoodHeadProps {
  food: SheetFood
  entry?: Entry
  onClose: () => void
  headingId?: string
}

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
        <div className="-me-2 -mt-1 flex flex-none">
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
        </div>
      </div>
      <AllergenNote food={food} />
    </div>
  )
}
