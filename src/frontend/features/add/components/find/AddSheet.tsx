'use client'

import type { ReactElement } from 'react'
import { UiSheet } from '@/frontend/components/ui'
import { useFoodAdding } from '@/frontend/hooks/foods/log/useFoodAdding'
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
  const asked = useFoodAdding()
  const at = useFoodPlace(asked)
  return (
    <UiSheet
      isOpen={asked !== null}
      onClose={foodAdding.close}
      title={<AddWherePills at={at} onChange={(where) => foodAdding.move(where)} />}
      size="bar"
    >
      <AddFoodSheet at={at} words={asked?.words ?? ''} />
    </UiSheet>
  )
}
