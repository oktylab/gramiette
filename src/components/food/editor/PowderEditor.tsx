import type { ReactElement } from 'react'
import { type Food, foods } from '@/contracts/foods'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { draftAsSold } from './foodDraft'
import { FoodEditor } from './FoodEditor'

interface PowderEditorProps {
  foodId: string
  onMade: (food: Food) => void
}

export function PowderEditor({ foodId, onMade }: PowderEditorProps): ReactElement {
  const { user } = useApp()
  const { food } = useData(foods.get, { params: { id: foodId } })
  return (
    <FoodEditor
      first={draftAsSold(food, user.energyUnit === 'kj')}
      purpose={{ editId: null, copyOf: foodId }}
      onMade={onMade}
    />
  )
}
