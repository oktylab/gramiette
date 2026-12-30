import type { ReactElement } from 'react'
import { foods } from '@/contracts/foods'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { FoodEditor } from './FoodEditor'
import { draftAsSold, draftOf } from './foodDraft'

interface StartedFoodProps {
  id: string
  /** this one is changed, and no copy of it made */
  isEdited: boolean
  /** what is typed are the values of the powder */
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
