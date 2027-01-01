import { useQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { avoidedIn } from '@/frontend/utils/foods/foodAvoided'
import { allergenNames } from '@/frontend/utils/foods/foodFacts'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodAllergenNoteProps {
  food: FoodSheetFood
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodAllergenNote({ food }: FoodAllergenNoteProps): ReactElement | null {
  const { t, user } = useApp()
  const avoided = user.settings.allergens
  const id = food.scores || !avoided.length ? null : food.foodId
  const { data: asked, isLoading } = useQuery({ ...foodQueries.get(id ?? ''), enabled: !!id })
  if (isLoading) return null
  const found = avoidedIn(food.scores ?? asked?.item.scores ?? {}, avoided)
  if (!found) return null
  if (found.kind === 'notStated') return <p className="mt-12 text-14/1.42 text-label-2">{t('allergen.notStated')}</p>
  return (
    <p className="mt-12 flex items-center gap-8 font-550 text-danger [--icon:1.25rem]" role="alert">
      <UiIcon name="warning" />
      <span>{t(`food.avoided.${found.kind}`, { list: allergenNames(found.ids, t) })}</span>
    </p>
  )
}
