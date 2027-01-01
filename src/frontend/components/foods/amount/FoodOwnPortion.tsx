import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { isOwnPortion, type Measured } from '@/shared/calculations/foods/measure'
import type { Amount } from '@/shared/calculations/nutrients/amounts'
import { LETTERS } from '@/shared/config/foods/limits'
import type { NutritionBasis } from '@/shared/schemas/foods/food'
import { tenths } from '@/shared/utils/numbers'
import { UiRow, UiTextField, UiButton, UiRowFrame } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { foodMutations } from '@/frontend/queries/foodMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodOwnPortionProps {
  foodId: string | null
  basis: NutritionBasis
  unit: string
  weight: Measured | null
  onAmount: (amount: Amount) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodOwnPortion({ foodId, basis, unit, weight, onAmount }: FoodOwnPortionProps): ReactElement {
  const { t, fmt } = useApp()
  const [name, setName] = useState<string | null>(null)
  const { mutate: add } = useMutation({
    ...foodMutations.addServing(),
    onSuccess: ({ item }) => {
      setName(null)
      onAmount({ amount: 1, unit: `serving:${item.id}` })
    },
  })
  const { mutate: forget } = useMutation({
    ...foodMutations.removeServing(),
    onSuccess: () => weight && onAmount({ amount: weight.quantity, unit: weight.unit }),
  })
  const label = name?.trim()
  const chosen = isOwnPortion(unit) ? basis.servings?.find(({ id }) => `serving:${id}` === unit) : undefined

  function keep(): void {
    if (!foodId || !weight || !label) return
    add({ foodId, label, quantity: tenths(weight.quantity), unit: weight.unit })
  }

  return (
    <>
      {foodId && weight && !chosen && name === null && (
        <UiRow
          title={t('food.savePortion', { amount: fmt.grams(weight.quantity, weight.unit) })}
          onClick={() => setName('')}
        />
      )}
      {name !== null && (
        <UiRowFrame
          as={
            <form
              onSubmit={(event) => {
                event.preventDefault()
                keep()
              }}
            />
          }
        >
          <span className="flex-1">
            <UiTextField
              autoFocus
              label={t('food.portionName')}
              maxLength={LETTERS.portion}
              value={name}
              onChange={setName}
            />
          </span>
          <UiButton size="small" isOff={!label}>
            {t('common.save')}
          </UiButton>
        </UiRowFrame>
      )}
      {chosen && <UiRow title={t('food.forgetPortion', { name: chosen.label })} onClick={() => forget(chosen.id)} />}
    </>
  )
}
