import type { ReactElement } from 'react'
import { EMPTY_DRAFT } from '@/components/food/editor/foodDraft'
import { FoodEditor } from '@/components/food/editor/FoodEditor'

export function NewFood(typed: { name: string; barcode: string }): ReactElement {
  return <FoodEditor first={{ ...EMPTY_DRAFT, ...typed }} purpose={{ editId: null, copyOf: null }} />
}
