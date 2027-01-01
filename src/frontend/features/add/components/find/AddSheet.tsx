'use client'

import { Activity, type ReactElement, useState, useSyncExternalStore } from 'react'
import { UiSheet } from '@/frontend/components/ui'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { useFoodPlace } from '@/frontend/hooks/foods/log/useFoodPlace'
import { foodAdding } from '@/frontend/services/foods/FoodAdding'
import { AddFoodSheet } from './AddFoodSheet'
import { AddWherePills } from './AddWherePills'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddSheetProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddSheet(_props: AddSheetProps): ReactElement {
  const asked = useSyncExternalStore(foodAdding.subscribe, foodAdding.now, () => null)
  const isHere = asked?.on === useAppPath()
  const at = useFoodPlace(asked)
  const [shown, setShown] = useState<number | null>(null)
  if (asked && isHere && shown !== asked.id) setShown(asked.id)
  const { id, words } = asked ?? { id: 0, words: '' }
  return (
    <Activity mode={asked && !isHere ? 'hidden' : 'visible'}>
      <UiSheet
        isOpen={asked !== null && (isHere || shown === id)}
        onClose={foodAdding.close}
        title={<AddWherePills at={at} onChange={(where) => foodAdding.move(where)} />}
        size="bar"
      >
        <AddFoodSheet key={id} at={at} words={words} />
      </UiSheet>
    </Activity>
  )
}
