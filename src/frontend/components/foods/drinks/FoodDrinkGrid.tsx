import type { ReactElement } from 'react'
import { UiChoice, UiEmojiPicture } from '@/frontend/components/ui'
import { type FoodDrinkKind, FOOD_DRINKS } from '@/frontend/config/foods/foodDrinks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useUiEmojiChoice } from '@/frontend/hooks/ui/useUiEmojiChoice'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrinkGridProps {
  value: FoodDrinkKind
  onPick: (kind: FoodDrinkKind) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodDrinkGrid({ value, onPick }: FoodDrinkGridProps): ReactElement {
  const { t } = useApp()
  const { placeOf, move } = useUiEmojiChoice()
  return (
    <UiChoice
      look="pictures"
      label={t('food.drink')}
      options={FOOD_DRINKS.map((kind) => ({
        label: (
          <>
            <UiEmojiPicture name={kind.icon} look="drink" place={placeOf(kind.id)} />
            {t(`drinks.kind.${kind.id}`)}
          </>
        ),
        isOn: kind.id === value.id,
        onPick: () => {
          onPick(kind)
          move(kind.id)
        },
      }))}
    />
  )
}
