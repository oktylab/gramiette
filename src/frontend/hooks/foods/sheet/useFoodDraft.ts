import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { Food } from '@/shared/schemas/foods/foods'
import { useApp } from '@/frontend/hooks/app/useApp'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { foodInTheWay, type FoodPurpose } from '@/frontend/services/foods/foodSaveFood'
import { type FoodDraft, toInput } from '@/frontend/utils/foods/foodDraft'
import { foodMutations } from '@/frontend/queries/foodMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodDraftChange {
  draft: FoodDraft
  onChange: (change: Partial<FoodDraft>) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodProblem {
  text: string
  foodId?: string | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrafting {
  draft: FoodDraft
  change: (change: Partial<FoodDraft>) => void
  isBusy: boolean
  problem: FoodProblem | null
  save: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodDraft(first: FoodDraft, purpose: FoodPurpose, onSaved: (food: Food) => void): FoodDrafting {
  const { t, user } = useApp()
  const [draft, setDraft] = useState(first)
  const { mutate, isPending, error } = useMutation({
    ...foodMutations.save(purpose),
    onSuccess: ({ item }) => onSaved(item),
  })

  function problemOf(failure: unknown): FoodProblem {
    const foodId = foodInTheWay(failure)
    return foodId === null ? { text: apiErrorText(failure, t, user.locale) } : { text: t('food.exists'), foodId }
  }

  return {
    draft,
    change: (change) => setDraft((typed) => ({ ...typed, ...change })),
    isBusy: isPending,
    problem: error ? problemOf(error) : null,
    save: () => mutate(toInput(draft, user.energyUnit === 'kj', t('food.portion'))),
  }
}
