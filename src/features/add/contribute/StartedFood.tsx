import type { ReactElement } from 'react'
import { draftAsSold, draftOf } from '@/components/food/editor/foodDraft'
import { FoodEditor } from '@/components/food/editor/FoodEditor'
import { foods } from '@/contracts/foods'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'

interface StartedFoodProps {
  id: string
  isEdited: boolean
  isSold: boolean
}

export function StartedFood({ id, isEdited, isSold }: StartedFoodProps): ReactElement {
  const { user } = useApp()
  const { food } = useData(foods.get, { params: { id } })
  const start = isSold ? draftAsSold : draftOf
  return (
    <FoodEditor
      first={start(food, user.energyUnit === 'kj')}
      purpose={{ editId: isEdited ? id : null, copyOf: isEdited ? null : id }}
    />
  )
}
