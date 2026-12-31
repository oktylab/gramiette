import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import type { Food } from '@/shared/schemas/foods/foods'
import { useApp } from '@/frontend/hooks/app/useApp'
import { draftAsSold, foodDraftOf } from '@/frontend/utils/foods/foodDraft'
import { FoodEditor } from './FoodEditor'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodStartedEditorProps {
  id: string
  isEdited?: boolean
  isSold?: boolean
  onMade?: (food: Food) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodStartedEditor({ id, isEdited, isSold, onMade }: FoodStartedEditorProps): ReactElement {
  const { user } = useApp()
  const { item: food } = useSuspenseQuery(foodQueries.get(id)).data
  const start = isSold ? draftAsSold : foodDraftOf
  return (
    <FoodEditor
      first={start(food, user.energyUnit === 'kj')}
      purpose={{ editId: isEdited ? id : null, copyOf: isEdited ? null : id }}
      onMade={onMade}
    />
  )
}
