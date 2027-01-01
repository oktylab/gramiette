import type { ReactElement } from 'react'
import { FoodDrinkSheet } from '@/frontend/components/foods/drinks/FoodDrinkSheet'
import { foodAdding } from '@/frontend/services/foods/FoodAdding'
import { goHome } from '@/frontend/services/navigation/navigationGoBack'
import { AddWeighSheet } from './AddWeighSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddOtherSheetProps {
  is: 'drink' | 'weight'
  date: string
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddOtherSheet({ is, date, onClose }: AddOtherSheetProps): ReactElement {
  function show(day: string): void {
    foodAdding.close()
    goHome(day)
  }
  if (is === 'drink') return <FoodDrinkSheet isOpen onClose={onClose} date={date} />
  return <AddWeighSheet day={date} onClose={onClose} onSaved={show} />
}
