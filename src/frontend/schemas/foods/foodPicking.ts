import type { Portion } from '@/shared/schemas/foods/food'
import type { Food } from '@/shared/schemas/foods/foods'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodPicking {
  onPick: (food: Food) => void
  onAdd?: ((item: FoodItem, portion: Portion | null) => void) | undefined
  chosen?: ReadonlySet<string>
  without?: string | undefined
  initialQuery?: string
  canScan?: boolean
}
