import { useQueryClient } from '@tanstack/react-query'
import { type KeyboardEvent, type ReactElement, type SubmitEvent, useState } from 'react'
import type { Food } from '@/shared/schemas/foods/foods'
import { FoodSheet } from '@/frontend/components/foods/sheet/FoodSheet'
import { UiButton, UiColumn, UiColumns, UiFormFoot } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodDraft } from '@/frontend/hooks/foods/sheet/useFoodDraft'
import { useFoodPlace } from '@/frontend/hooks/foods/log/useFoodPlace'
import { foodFocusNextField } from '@/frontend/services/foods/foodFocusNextField'
import type { FoodPurpose } from '@/frontend/services/foods/foodSaveFood'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'
import { type FoodDraft, missingField } from '@/frontend/utils/foods/foodDraft'
import { type FoodSheetFood, sheetFoodFromFood } from '@/frontend/utils/foods/foodSheetFood'
import { FoodExtraFields } from './FoodExtraFields'
import { FoodNameFields } from './FoodNameFields'
import { FoodNutrientFields } from './FoodNutrientFields'
import { FoodProblemNote } from './FoodProblemNote'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodEditorProps {
  first: FoodDraft
  purpose: FoodPurpose
  onMade?: ((food: Food) => void) | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodEditor({ first, purpose, onMade }: FoodEditorProps): ReactElement {
  const { t } = useApp()
  const client = useQueryClient()
  const at = useFoodPlace()
  const [made, setMade] = useState<FoodSheetFood | null>(null)
  const { draft, change, isBusy, problem, save } = useFoodDraft(first, purpose, finish)
  const missing = missingField(draft)

  function finish(food: Food): void {
    if (onMade) return onMade(food)
    if (!purpose.editId) return setMade(sheetFoodFromFood(food))
    navigationLayers.closeLeft(1)
    goBack('/library')
  }

  function leave(): void {
    setMade(null)
    goBack('/library')
  }

  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (!missing) return save()
    const field = event.currentTarget.elements.namedItem(missing)
    if (field instanceof HTMLInputElement) field.focus()
  }

  function goOn(event: KeyboardEvent<HTMLFormElement>): void {
    if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return
    event.preventDefault()
    event.stopPropagation()
    foodFocusNextField(event.currentTarget, event.target)
  }

  function open(id: string): void {
    client.query(foodQueries.get(id)).then(
      ({ item: food }) => setMade(sheetFoodFromFood(food)),
      () => undefined,
    )
  }

  return (
    <>
      <UiColumns look="form" as={<form onSubmit={submit} onKeyDownCapture={goOn} />}>
        <UiColumn look="form">
          <FoodNameFields draft={draft} onChange={change} />
          <FoodNutrientFields draft={draft} onChange={change} />
        </UiColumn>
        <UiColumn look="form">
          <FoodExtraFields draft={draft} onChange={change} />
        </UiColumn>
        <UiFormFoot>
          {problem && <FoodProblemNote {...problem} onOpen={open} />}
          <UiButton look={missing ? 'plain' : 'primary'} isOff={isBusy}>
            {t(missing ? `food.missing.${missing}` : 'common.save')}
          </UiButton>
        </UiFormFoot>
      </UiColumns>
      <FoodSheet
        isOpen={!!made}
        onClose={leave}
        food={made}
        date={at.date}
        meal={at.meal}
        sourceKind={draft.barcode ? 'barcode' : 'search'}
      />
    </>
  )
}
