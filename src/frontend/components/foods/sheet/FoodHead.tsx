import type { ReactElement } from 'react'
import { sourceOf } from '@/shared/calculations/foods/foodSources'
import type { Entry } from '@/shared/schemas/diary/diaryEntries'
import { FoodAllergenNote } from '@/frontend/components/foods/facts/FoodAllergenNote'
import { FoodPic } from '@/frontend/components/foods/picture/FoodPic'
import { FoodSourceMark } from '@/frontend/components/foods/row/FoodSourceMark'
import { UiIcon, UiIconButton, UiSheetActions } from '@/frontend/components/ui'
import { UI_SHEET_TITLE_LOOK } from '@/frontend/config/ui/uiSheetLooks'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodFavourites } from '@/frontend/hooks/foods/item/useFoodFavourites'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { FoodMenu } from './FoodMenu'
import { FoodPhoto } from './FoodPhoto'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodHeadProps {
  food: FoodSheetFood
  entry?: Entry | undefined
  onClose: () => void
  headingId?: string | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodHead({ food, entry, onClose, headingId }: FoodHeadProps): ReactElement {
  const { t, user } = useApp()
  const favourites = useFoodFavourites()
  const { foodId, source, imageUrl, icon } = food
  const isStarred = !!foodId && favourites.ids.has(foodId)
  const name = food.names?.[user.locale] ?? food.name
  const under = food.brand || sourceOf(source)?.name
  return (
    <div>
      <div className="flex items-start gap-12">
        {imageUrl ? (
          <FoodPhoto src={imageUrl} icon={icon} name={name} />
        ) : (
          <FoodPic src={null} icon={icon} look="big" />
        )}
        <div className="min-w-0 flex-1 self-center">
          <h2 id={headingId} className={uiLooks('line-clamp-2', UI_SHEET_TITLE_LOOK)}>
            {name}
          </h2>
          {under && (
            <div className="-me-cut truncate pe-cut text-14/1.42 text-label-2">
              <FoodSourceMark source={source} food={food} />
              {under}
            </div>
          )}
        </div>
        <UiSheetActions>
          {foodId && (
            <UiIconButton label={t('food.star')} isPressed={isStarred} onClick={() => favourites.toggle(foodId)}>
              <UiIcon name="star" isFilled={isStarred} />
            </UiIconButton>
          )}
          <FoodMenu food={food} entry={entry} onClose={onClose} />
        </UiSheetActions>
      </div>
      <FoodAllergenNote food={food} />
    </div>
  )
}
