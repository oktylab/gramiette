'use client'
import type { ReactElement } from 'react'
import { useWhereOf } from '@/components/food/log/useWhereOf'
import { Sheet } from '@/components/ui'
import { AddFoods } from '@/features/add/find/AddFoods'
import { AddWhere } from '@/features/add/find/AddWhere'
import { addFood } from '@/page/app/addFood'
import { useAddFood } from '@/page/app/useAddFood'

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
