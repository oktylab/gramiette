'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { useWhereOf } from '@/features/food/useWhereOf'
import { addFood } from '@/page/app/add/addFood'
import { useAddFood } from '@/page/app/add/useAddFood'
import { AddFoods } from './AddFoods'
import { AddWhere } from './AddWhere'

// Lies over the page it was asked for on, with the bar still there. The meal is the title, and is changed right there.
export function AddSheet(): ReactElement {
  const asked = useAddFood()
  const at = useWhereOf(asked?.date, asked?.meal)
  return (
    <Sheet
      open={asked !== null}
      onClose={addFood.close}
      title={<AddWhere at={at} onChange={(where) => addFood.move(where)} />}
      hasBar
    >
      <AddFoods at={at} words={asked?.words ?? ''} />
    </Sheet>
  )
}
