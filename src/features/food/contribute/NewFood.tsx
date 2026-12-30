import type { ReactElement } from 'react'
import { FoodEditor } from './FoodEditor'
import { EMPTY_DRAFT } from './foodDraft'

export function NewFood(typed: { name: string; barcode: string }): ReactElement {
  return <FoodEditor first={{ ...EMPTY_DRAFT, ...typed }} purpose={{ editId: null, copyOf: null }} />
}
