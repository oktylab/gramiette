import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { tryNutrients } from '@/shared/calculations/nutrients/amounts'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import { FoodRow } from '@/frontend/components/foods/row/FoodRow'
import { UiRow, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodAmountText } from '@/frontend/hooks/foods/amount/useFoodAmountText'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import { tidyName } from '@/frontend/utils/format/formatFoodName'
import { inputOf, resizedInput, scaleAmount } from '@/frontend/features/library/utils/libraryRecipeInput'
import { foodMutations } from '@/frontend/queries/foodMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'
import { LibraryPortionsRow } from './LibraryPortionsRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryRecipeFoodsProps {
  food: RecipeFood
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryRecipeFoods({ food }: LibraryRecipeFoodsProps): ReactElement {
  const { t } = useApp()
  const amountText = useFoodAmountText()
  const { id, name } = food
  const { servings, split, ingredients } = food.recipe
  const [cookedFor, setCookedFor] = useState<number | null>(servings)
  const factor = (cookedFor || servings) / servings
  const { mutate: save } = useMutation(foodMutations.saveRecipe(id))
  const { mutate: keep } = useMutation({
    ...foodMutations.saveRecipe(id),
    onSuccess: ({ item }) =>
      noticeToasts.show(t('library.nowMakes', { n: item.recipe.servings }), {
        about: name,
        action: noticeUndo(t, () => save(inputOf(food))),
      }),
  })
  return (
    <UiPanel>
      {!split && <LibraryPortionsRow title={t('library.makeFor')} value={cookedFor} onChange={setCookedFor} />}
      {!!cookedFor && factor !== 1 && (
        <UiRow icon="check" title={t('library.keepSize')} onClick={() => keep(resizedInput(food, cookedFor))} />
      )}
      {ingredients.map(({ foodId, amount, unit, snapshot }, index) => {
        const { source, icon, imageUrl = null } = snapshot
        const scaled = scaleAmount(amount, unit, factor)
        return (
          <FoodRow
            key={index}
            name={tidyName(snapshot.name)}
            icon={icon ?? foodIcons.of(snapshot.name)}
            pic={imageUrl}
            sub={amountText(snapshot, scaled, unit)}
            energy={{ kcal: tryNutrients(snapshot, { amount: scaled, unit })?.nutrients.energy }}
            onOpen={foodId && source === 'recipe' ? () => openPage(`/recipes/${foodId}`) : undefined}
          />
        )
      })}
    </UiPanel>
  )
}
