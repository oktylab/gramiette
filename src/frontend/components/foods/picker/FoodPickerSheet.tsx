import type { ReactElement } from 'react'
import { UiSheet, UiSheetFoot } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodPicking } from '@/frontend/schemas/foods/foodPicking'
import { foodCount } from '@/frontend/utils/foods/foodItem'
import { FoodPickerBody } from './FoodPickerBody'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPickerSheetProps extends FoodPicking {
  isOpen: boolean
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodPickerSheet({ isOpen, onClose, ...picking }: FoodPickerSheetProps): ReactElement {
  const { t } = useApp()
  return (
    <UiSheet
      isOpen={isOpen}
      onClose={onClose}
      title={t(picking.onAdd ? 'food.pickSeveral' : 'food.pickOne')}
      size="full"
    >
      <FoodPickerBody key={picking.initialQuery} {...picking} />
      {picking.onAdd && !!picking.chosen?.size && (
        <UiSheetFoot label={`${t('common.done')}, ${foodCount(picking.chosen.size, t)}`} onGo={onClose} />
      )}
    </UiSheet>
  )
}
